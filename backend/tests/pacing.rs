use codex_proxy_plugin_smooth_quota::{
    config::{PacerConfig, PacingMode},
    pacing::{
        AccountAction, CyclePosition, DAY_MS, WEEK_MS, WeeklyWindow, compute_cycle_position,
        compute_slot_budget, evaluate_account, select_weekly_window,
    },
    state::AccountPacerRecord,
};
use gateway_plugin_sdk::call::data::{QuotaDetails, QuotaWindowDetails};

fn sample_window(used_percent: f64, reset_at_ms: i64) -> WeeklyWindow {
    WeeklyWindow {
        key: "weekly".to_owned(),
        label: "Weekly".to_owned(),
        window_seconds: 604_800,
        used_percent,
        reset_at_ms,
        limit_reached: false,
    }
}

/// 固定映射：slot 0 = 周一 (0), slot 1 = 周二 (1), ..., slot 6 = 周日 (6)。
fn mon_to_sun_from(cycle_start_ms: i64) -> impl FnMut(i64) -> usize {
    move |ts_ms: i64| {
        let day = ((ts_ms - cycle_start_ms).max(0) / DAY_MS) as usize;
        day % 7
    }
}

#[test]
fn cycle_slots_align_backwards_from_reset_at_ms() {
    let reset_at_ms = 1_760_000_000_000i64;
    let cycle_start = reset_at_ms - WEEK_MS;

    match compute_cycle_position(reset_at_ms, cycle_start + 1_000) {
        CyclePosition::Active(slot) => {
            assert_eq!(slot.slot_index, 0);
            assert_eq!(slot.slot_start_ms, cycle_start);
            assert_eq!(slot.slot_end_ms, cycle_start + DAY_MS);
        }
        CyclePosition::Expired => panic!("expected active slot 0"),
    }

    match compute_cycle_position(reset_at_ms, reset_at_ms - 60_000) {
        CyclePosition::Active(slot) => {
            assert_eq!(slot.slot_index, 6);
            assert_eq!(slot.slot_end_ms, reset_at_ms);
        }
        CyclePosition::Expired => panic!("expected active slot 6"),
    }

    assert_eq!(
        compute_cycle_position(reset_at_ms, reset_at_ms),
        CyclePosition::Expired
    );
}

#[test]
fn seven_day_mode_smoothly_distributes_and_pauses_then_resumes_next_slot() {
    let reset_at_ms = 2_000_000_000_000i64;
    let cycle_start = reset_at_ms - WEEK_MS;
    let config = PacerConfig {
        mode: PacingMode::SevenDay,
        weekly_cap_percent: 98.0,
        daily_hard_cap_percent: 25.0,
        ..PacerConfig::default()
    };

    let mut record = AccountPacerRecord::default();

    // 第 1 槽刚开始（0% 已用），目标阈值 = 98 / 7 = 14.0%
    let t0 = cycle_start + 3_600_000;
    let w0 = sample_window(0.0, reset_at_ms);
    let out0 = evaluate_account(
        &config,
        &mut record,
        true,
        Some(&w0),
        Some(t0),
        t0,
        mon_to_sun_from(cycle_start),
    );
    assert_eq!(out0.action, AccountAction::None);
    assert_eq!(out0.budget.unwrap().stop_threshold_percent, 14.0);

    // 同一槽消耗到 14.5%（允许分钟级轻微超限后触发暂停）
    let t1 = cycle_start + 6 * 3_600_000;
    let w1 = sample_window(14.5, reset_at_ms);
    let out1 = evaluate_account(
        &config,
        &mut record,
        true,
        Some(&w1),
        Some(t1),
        t1,
        mon_to_sun_from(cycle_start),
    );
    assert_eq!(out1.action, AccountAction::Pause);
    // 模拟宿主 batch-update 成功暂停后写入所有权标记
    record.paused_by_plugin = true;

    // 进入第 2 槽，仍持有上一槽末缓存快照 14.5% -> 自动恢复开启
    let t2 = cycle_start + DAY_MS + 60_000;
    let out2 = evaluate_account(
        &config,
        &mut record,
        false,
        Some(&w1),
        Some(t1),
        t2,
        mon_to_sun_from(cycle_start),
    );
    assert_eq!(out2.action, AccountAction::Resume);
    // 第 2 槽剩余额度 = 98 - 14.5 = 83.5%，剩余 6 天 -> 83.5 / 6 = 13.92%，新阈值 = 28.42%
    assert!((out2.budget.unwrap().stop_threshold_percent - 28.42).abs() < 0.02);
}

#[test]
fn six_day_and_five_day_modes_weight_workdays_higher_than_weekends() {
    let reset_at_ms = 2_000_000_000_000i64;
    let cycle_start = reset_at_ms - WEEK_MS;
    let CyclePosition::Active(slot_mon) = compute_cycle_position(reset_at_ms, cycle_start + 1_000)
    else {
        panic!("expected active");
    };
    let CyclePosition::Active(slot_sat) =
        compute_cycle_position(reset_at_ms, cycle_start + 5 * DAY_MS + 1_000)
    else {
        panic!("expected active");
    };

    // 6d 模式：slot 0..6 权重 = [1, 1, 1, 1, 1, 0.5] 总权重 5.5
    let cfg6 = PacerConfig {
        mode: PacingMode::SixDay,
        weekly_cap_percent: 95.0,
        daily_hard_cap_percent: 30.0,
        ..PacerConfig::default()
    };
    let mon_budget = compute_slot_budget(&cfg6, slot_mon, 0.0, 0, mon_to_sun_from(cycle_start));
    let sat_budget = compute_slot_budget(&cfg6, slot_sat, 85.0, 0, mon_to_sun_from(cycle_start));
    assert!((mon_budget.base_allowance_percent - 17.27).abs() < 0.05);
    assert_eq!(sat_budget.weekday_weight, 0.5);
    assert_eq!(sat_budget.base_allowance_percent, 10.0);

    // 5d 模式：前 5 个槽（周一~周五）平摊 95% -> 每天 19.0%，周六（slot 5 >= target_days 5）允许消耗剩余余量
    let cfg5 = PacerConfig {
        mode: PacingMode::FiveDay,
        weekly_cap_percent: 95.0,
        daily_hard_cap_percent: 25.0,
        ..PacerConfig::default()
    };
    let mon5 = compute_slot_budget(&cfg5, slot_mon, 0.0, 0, mon_to_sun_from(cycle_start));
    assert!((mon5.base_allowance_percent - 19.0).abs() < 0.05);
}

#[test]
fn custom_mode_supports_zero_weight_rest_day_and_manual_force_enable() {
    let reset_at_ms = 2_000_000_000_000i64;
    let cycle_start = reset_at_ms - WEEK_MS;
    let cfg = PacerConfig {
        mode: PacingMode::Custom,
        weekly_cap_percent: 95.0,
        daily_hard_cap_percent: 25.0,
        custom_target_days: 7,
        // 周一到周五 1.0，周六周日 0.0（休眠日）
        custom_weights: [1.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0],
        ..PacerConfig::default()
    };

    let CyclePosition::Active(slot_sat) =
        compute_cycle_position(reset_at_ms, cycle_start + 5 * DAY_MS + 1_000)
    else {
        panic!("expected active");
    };

    // 周六权重 0 -> 无额外加额时基础配额为 0（休眠）
    let rest_budget = compute_slot_budget(&cfg, slot_sat, 50.0, 0, mon_to_sun_from(cycle_start));
    assert_eq!(rest_budget.base_allowance_percent, 0.0);
    assert_eq!(rest_budget.stop_threshold_percent, 50.0);

    // 用户点击「强制开启 (+1天平滑额度)」后，即使在休眠日也能按回退步长释放 1 天额度
    let boosted_1 = compute_slot_budget(&cfg, slot_sat, 50.0, 1, mon_to_sun_from(cycle_start));
    assert!(boosted_1.grant_step_percent > 10.0);
    assert!(boosted_1.stop_threshold_percent > 60.0);

    // 再次点击可继续叠加
    let boosted_2 = compute_slot_budget(&cfg, slot_sat, 50.0, 2, mon_to_sun_from(cycle_start));
    assert!(boosted_2.stop_threshold_percent > boosted_1.stop_threshold_percent);
}

#[test]
fn never_re_enables_account_disabled_by_admin() {
    let reset_at_ms = 2_000_000_000_000i64;
    let cycle_start = reset_at_ms - WEEK_MS;
    let cfg = PacerConfig::default();
    let mut record = AccountPacerRecord {
        paused_by_plugin: false,
        ..AccountPacerRecord::default()
    };

    let t = cycle_start + 3_600_000;
    let w = sample_window(5.0, reset_at_ms);
    let out = evaluate_account(
        &cfg,
        &mut record,
        false,
        Some(&w),
        Some(t),
        t,
        mon_to_sun_from(cycle_start),
    );
    assert_eq!(out.action, AccountAction::None);
}

#[test]
fn expired_cycle_resumes_paused_account_without_re_pausing_on_stale_snapshot() {
    let old_reset_at_ms = 2_000_000_000_000i64;
    let cycle_start = old_reset_at_ms - WEEK_MS;
    let cfg = PacerConfig::default();
    let mut record = AccountPacerRecord {
        paused_by_plugin: true,
        cycle_reset_at_ms: Some(old_reset_at_ms),
        slot_index: Some(6),
        ..AccountPacerRecord::default()
    };

    // 当前时间已跨过 old_reset_at_ms，但宿主本地快照还是上周 96% 的旧数据
    let now = old_reset_at_ms + 120_000;
    let stale_window = sample_window(96.0, old_reset_at_ms);
    let out = evaluate_account(
        &cfg,
        &mut record,
        false,
        Some(&stale_window),
        Some(old_reset_at_ms - 600_000),
        now,
        mon_to_sun_from(cycle_start),
    );
    assert_eq!(out.action, AccountAction::Resume);
    assert_eq!(record.manual_grants, 0);
}

#[test]
fn selects_primary_weekly_window_over_model_specific_limit() {
    let details = QuotaDetails {
        schema_version: 1,
        account_id: "acct_1".to_owned(),
        observed_at_ms: Some(1_000),
        limit_reached: false,
        credits: None,
        windows: vec![
            QuotaWindowDetails {
                key: "5h".to_owned(),
                group: "primary".to_owned(),
                label: "5h".to_owned(),
                limit_id: None,
                limit_name: None,
                role: Some("primary".to_owned()),
                window_seconds: Some(18_000),
                used_percent: Some(50.0),
                reset_at_ms: Some(20_000),
                limit_reached: false,
            },
            QuotaWindowDetails {
                key: "spark_weekly".to_owned(),
                group: "spark".to_owned(),
                label: "Spark Weekly".to_owned(),
                limit_id: Some("codex_spark".to_owned()),
                limit_name: Some("Spark".to_owned()),
                role: Some("secondary".to_owned()),
                window_seconds: Some(604_800),
                used_percent: Some(90.0),
                reset_at_ms: Some(500_000),
                limit_reached: false,
            },
            QuotaWindowDetails {
                key: "weekly".to_owned(),
                group: "primary".to_owned(),
                label: "Weekly".to_owned(),
                limit_id: None,
                limit_name: None,
                role: Some("secondary".to_owned()),
                window_seconds: Some(604_800),
                used_percent: Some(22.5),
                reset_at_ms: Some(600_000),
                limit_reached: false,
            },
        ],
    };

    let picked = select_weekly_window(&details).expect("should select primary weekly window");
    assert_eq!(picked.key, "weekly");
    assert_eq!(picked.used_percent, 22.5);
}
