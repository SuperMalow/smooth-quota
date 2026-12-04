use chrono::{Datelike, Local, TimeZone, Weekday};
use gateway_plugin_sdk::call::data::{QuotaDetails, QuotaWindowDetails};
use serde::{Deserialize, Serialize};

use crate::config::PacerConfig;
use crate::state::AccountPacerRecord;

pub const DAY_MS: i64 = 86_400_000;
pub const WEEK_MS: i64 = 7 * DAY_MS;

/// OpenAI 7 天周窗口秒数容差区间（6 天 ~ 8 天，覆盖标准 604800 秒）。
const MIN_WEEKLY_WINDOW_SECONDS: u64 = 6 * 86_400;
const MAX_WEEKLY_WINDOW_SECONDS: u64 = 8 * 86_400;

/// 避免浮点精度误差导致 14.285714285714285 与 14.285714285714286 误判。
const EPSILON: f64 = 1e-6;

#[derive(Debug, Clone, PartialEq)]
pub struct WeeklyWindow {
    pub key: String,
    pub label: String,
    pub window_seconds: u64,
    pub used_percent: f64,
    pub reset_at_ms: i64,
    pub limit_reached: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SlotBounds {
    pub cycle_start_ms: i64,
    pub reset_at_ms: i64,
    pub slot_index: u8,
    pub slot_start_ms: i64,
    pub slot_end_ms: i64,
}

impl SlotBounds {
    /// 槽位中点时刻（用于按本机系统时间判断该 24h 槽主要落在星期几）。
    #[must_use]
    pub const fn midpoint_ms(self) -> i64 {
        self.slot_start_ms + DAY_MS / 2
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CyclePosition {
    Active(SlotBounds),
    Expired,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SlotBudget {
    pub weekday_index: usize,
    pub weekday_weight: f64,
    pub base_allowance_percent: f64,
    pub grant_step_percent: f64,
    pub stop_threshold_percent: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AccountAction {
    None,
    Pause,
    Resume,
}

#[derive(Debug, Clone, PartialEq)]
pub struct EvaluationOutcome {
    pub action: AccountAction,
    pub reason: Option<String>,
    pub budget: Option<SlotBudget>,
    pub slot: Option<SlotBounds>,
}

/// 从 `QuotaDetails` 中选出主 7 天周窗口。
#[must_use]
pub fn select_weekly_window(details: &QuotaDetails) -> Option<WeeklyWindow> {
    let mut best: Option<(i32, &QuotaWindowDetails, f64, i64, u64)> = None;
    for window in &details.windows {
        let Some(window_seconds) = window.window_seconds else {
            continue;
        };
        if !(MIN_WEEKLY_WINDOW_SECONDS..=MAX_WEEKLY_WINDOW_SECONDS).contains(&window_seconds) {
            continue;
        }
        let (Some(used_percent), Some(reset_at_ms)) = (window.used_percent, window.reset_at_ms)
        else {
            continue;
        };
        if !used_percent.is_finite() {
            continue;
        }
        let score = score_weekly_window(window);
        let replace = match &best {
            None => true,
            Some((best_score, best_win, best_used, _, _)) => {
                score > *best_score
                    || (score == *best_score && window.key.len() < best_win.key.len())
                    || (score == *best_score
                        && window.key.len() == best_win.key.len()
                        && used_percent > *best_used)
            }
        };
        if replace {
            best = Some((score, window, used_percent, reset_at_ms, window_seconds));
        }
    }

    best.map(
        |(_, window, used_percent, reset_at_ms, window_seconds)| WeeklyWindow {
            key: window.key.clone(),
            label: window.label.clone(),
            window_seconds,
            used_percent: used_percent.clamp(0.0, 100.0),
            reset_at_ms,
            limit_reached: window.limit_reached,
        },
    )
}

fn score_weekly_window(window: &QuotaWindowDetails) -> i32 {
    let mut score = 0;
    if window.limit_id.is_none() {
        score += 100;
    }
    let group = window.group.to_ascii_lowercase();
    if group.is_empty() || group == "primary" || group == "default" || group == "codex" {
        score += 50;
    }
    if window.role.as_deref() == Some("secondary") {
        score += 10;
    }
    if window.window_seconds == Some(604_800) {
        score += 5;
    }
    score
}

/// 按账号自身 `reset_at_ms` 倒推 7 个独立 24 小时槽。
#[must_use]
pub fn compute_cycle_position(reset_at_ms: i64, now_ms: i64) -> CyclePosition {
    if now_ms >= reset_at_ms {
        return CyclePosition::Expired;
    }
    let cycle_start_ms = reset_at_ms.saturating_sub(WEEK_MS);
    let elapsed_ms = now_ms.saturating_sub(cycle_start_ms).max(0);
    let slot_index = (elapsed_ms / DAY_MS).min(6) as u8;
    let slot_start_ms = cycle_start_ms + i64::from(slot_index) * DAY_MS;
    let slot_end_ms = slot_start_ms + DAY_MS;
    CyclePosition::Active(SlotBounds {
        cycle_start_ms,
        reset_at_ms,
        slot_index,
        slot_start_ms,
        slot_end_ms,
    })
}

/// 将 UTC 毫秒时间戳转换为本机系统时间的星期索引（周一=0 .. 周日=6）。
#[must_use]
pub fn local_weekday_index(timestamp_ms: i64) -> usize {
    Local
        .timestamp_millis_opt(timestamp_ms)
        .earliest()
        .map_or(0, |dt| weekday_to_index(dt.weekday()))
}

const fn weekday_to_index(weekday: Weekday) -> usize {
    match weekday {
        Weekday::Mon => 0,
        Weekday::Tue => 1,
        Weekday::Wed => 2,
        Weekday::Thu => 3,
        Weekday::Fri => 4,
        Weekday::Sat => 5,
        Weekday::Sun => 6,
    }
}

/// 计算指定槽位在动态平滑平摊算法下的本槽配额与手动追加步长。
#[must_use]
pub fn compute_slot_budget<F>(
    config: &PacerConfig,
    slot: SlotBounds,
    baseline_used_percent: f64,
    manual_grants: u32,
    mut weekday_fn: F,
) -> SlotBudget
where
    F: FnMut(i64) -> usize,
{
    let weights = config.effective_weights();
    let target_days = config.effective_target_days().clamp(1, 7);
    let weekday_index = weekday_fn(slot.midpoint_ms()) % 7;
    let w_cur = weights[weekday_index].max(0.0);

    let baseline = baseline_used_percent.clamp(0.0, 100.0);
    let rem_quota = (config.weekly_cap_percent - baseline).max(0.0);

    let base_allowance = if w_cur <= EPSILON {
        0.0
    } else if slot.slot_index >= target_days {
        rem_quota.min(config.daily_hard_cap_percent)
    } else {
        let mut weight_sum = 0.0;
        for idx in slot.slot_index..target_days {
            let mid = slot.cycle_start_ms + i64::from(idx) * DAY_MS + DAY_MS / 2;
            let day_idx = weekday_fn(mid) % 7;
            weight_sum += weights[day_idx].max(0.0);
        }
        if weight_sum <= EPSILON {
            0.0
        } else {
            (rem_quota * (w_cur / weight_sum)).min(config.daily_hard_cap_percent)
        }
    };

    // 单次“手动强制开启 (+1天平滑额度)”追加的步长：
    // 正常有基础额度的日子直接沿用 base_allowance；
    // 若当天权重为 0（休眠日）或本槽基础额度过小，则回退为剩余正权重天数均摊或周均单日额度。
    let grant_step = if base_allowance > 0.5 {
        base_allowance
    } else {
        let mut remaining_positive = 0u32;
        for idx in slot.slot_index..7 {
            let mid = slot.cycle_start_ms + i64::from(idx) * DAY_MS + DAY_MS / 2;
            let day_idx = weekday_fn(mid) % 7;
            if weights[day_idx] > EPSILON {
                remaining_positive += 1;
            }
        }
        let fallback = if remaining_positive > 0 && rem_quota > EPSILON {
            rem_quota / f64::from(remaining_positive)
        } else {
            config.weekly_cap_percent / f64::from(target_days)
        };
        fallback.min(config.daily_hard_cap_percent).max(1.0)
    };

    let raw_threshold = baseline + base_allowance + f64::from(manual_grants) * grant_step;
    let ceiling = if manual_grants > 0 {
        100.0
    } else {
        config.weekly_cap_percent
    };
    let stop_threshold = raw_threshold.min(ceiling);

    SlotBudget {
        weekday_index,
        weekday_weight: w_cur,
        base_allowance_percent: round2(base_allowance),
        grant_step_percent: round2(grant_step),
        stop_threshold_percent: round2(stop_threshold),
    }
}

/// 评估单个受控账号的状态迁移与启停动作（纯函数，便于完整单测）。
///
/// # 关键不变量
/// - 若账号当前 `host_enabled == false` 且 `record.paused_by_plugin == false`，表示该账号由管理员或宿主禁用，插件**绝不**自动开启。
/// - 跨入新 24h 槽或周周期已过期（`now_ms >= reset_at_ms`）时，清空上一槽基线与手动追加次数；若账号由插件暂停，则触发恢复开启。
/// - 跨过 `reset_at_ms` 后在宿主尚未观测到新周快照前，绝不用上周旧读数再次关闭账号。
pub fn evaluate_account<F>(
    config: &PacerConfig,
    record: &mut AccountPacerRecord,
    host_enabled: bool,
    window: Option<&WeeklyWindow>,
    observed_at_ms: Option<i64>,
    now_ms: i64,
    mut weekday_fn: F,
) -> EvaluationOutcome
where
    F: FnMut(i64) -> usize,
{
    // 若账号已在外部被重新启用，同步修正本插件所有权标记
    if host_enabled && record.paused_by_plugin {
        record.paused_by_plugin = false;
        record.paused_at_ms = None;
        record.pause_reason = None;
    }

    let Some(window) = window else {
        // 没有可用的 7 天周窗口观测：若之前被插件暂停且已到原定下次恢复时刻，应恢复开启
        if !host_enabled
            && record.paused_by_plugin
            && record.next_resume_at_ms.is_some_and(|ts| now_ms >= ts)
        {
            return EvaluationOutcome {
                action: AccountAction::Resume,
                reason: Some("已到达下次恢复时刻，当前无新周限快照，先恢复运行".to_owned()),
                budget: None,
                slot: None,
            };
        }
        return EvaluationOutcome {
            action: AccountAction::None,
            reason: None,
            budget: None,
            slot: None,
        };
    };

    record.last_observed_at_ms = observed_at_ms;
    record.last_used_percent = Some(window.used_percent);
    record.window_key = Some(window.key.clone());

    match compute_cycle_position(window.reset_at_ms, now_ms) {
        CyclePosition::Expired => {
            // 宿主快照里的 reset_at_ms 已过期：账号已进入新的 7 天周期，等待首笔真实请求刷新快照。
            record.cycle_reset_at_ms = Some(window.reset_at_ms);
            record.slot_index = None;
            record.slot_start_ms = None;
            record.slot_end_ms = None;
            record.baseline_used_percent = None;
            record.manual_grants = 0;
            record.next_resume_at_ms = None;

            if !host_enabled && record.paused_by_plugin {
                return EvaluationOutcome {
                    action: AccountAction::Resume,
                    reason: Some("7 天周限周期已重置，恢复账号等待新周期快照".to_owned()),
                    budget: None,
                    slot: None,
                };
            }
            EvaluationOutcome {
                action: AccountAction::None,
                reason: None,
                budget: None,
                slot: None,
            }
        }
        CyclePosition::Active(slot) => {
            let slot_changed = record.cycle_reset_at_ms != Some(slot.reset_at_ms)
                || record.slot_index != Some(slot.slot_index);

            if slot_changed {
                record.cycle_reset_at_ms = Some(slot.reset_at_ms);
                record.slot_index = Some(slot.slot_index);
                record.slot_start_ms = Some(slot.slot_start_ms);
                record.slot_end_ms = Some(slot.slot_end_ms);
                record.manual_grants = 0;

                // 若该快照在当前新槽开始后（或刚好可用）产生，作为本槽基线；
                // 即使快照来自上一槽末（账号刚暂停了一整晚），其 used_percent 依然准确反映了本槽起点已用百分比。
                record.baseline_used_percent = Some(window.used_percent);
                record.next_resume_at_ms = Some(slot.slot_end_ms);
            } else if record.baseline_used_percent.is_none() {
                record.baseline_used_percent = Some(window.used_percent);
                record.next_resume_at_ms = Some(slot.slot_end_ms);
            } else if let Some(base) = record.baseline_used_percent
                && window.used_percent + EPSILON < base
            {
                // 若实际读数低于记录基线（例如账号套餐变更或上游回落），向下校准基线
                record.baseline_used_percent = Some(window.used_percent);
            }

            let baseline = record.baseline_used_percent.unwrap_or(window.used_percent);
            let budget = compute_slot_budget(
                config,
                slot,
                baseline,
                record.manual_grants,
                &mut weekday_fn,
            );

            // 若当前已被管理员（非插件）手动禁用，绝不干预
            if !host_enabled && !record.paused_by_plugin {
                return EvaluationOutcome {
                    action: AccountAction::None,
                    reason: None,
                    budget: Some(budget),
                    slot: Some(slot),
                };
            }

            // 插件暂停中，检查是否需要恢复：
            // 1) 刚进入新槽且本槽仍有可用额度（未达本槽阈值，且未触及上游限额）；
            // 2) 或者配置调整/手动加额后当前已用低于新阈值。
            let reached_slot_limit = window.limit_reached
                || window.used_percent + EPSILON >= budget.stop_threshold_percent;

            if !host_enabled && record.paused_by_plugin {
                if !reached_slot_limit {
                    return EvaluationOutcome {
                        action: AccountAction::Resume,
                        reason: Some(format!(
                            "进入第 {}/7 槽（当前 {:.1}% < 阈值 {:.1}%），恢复启用",
                            slot.slot_index + 1,
                            window.used_percent,
                            budget.stop_threshold_percent
                        )),
                        budget: Some(budget),
                        slot: Some(slot),
                    };
                }
                // 仍达阈值（例如周限已达 W 或今日权重为 0），保持暂停并更新预计下次恢复时间
                record.next_resume_at_ms = Some(
                    if window.used_percent + EPSILON >= config.weekly_cap_percent {
                        slot.reset_at_ms
                    } else {
                        slot.slot_end_ms
                    },
                );
                return EvaluationOutcome {
                    action: AccountAction::None,
                    reason: None,
                    budget: Some(budget),
                    slot: Some(slot),
                };
            }

            // 当前处于启用状态：仅在插件开关 enabled=true 时执行自动暂停
            if config.enabled && host_enabled && reached_slot_limit {
                let reason = if window.limit_reached {
                    "上游已标记周限触顶，暂停至周期重置".to_owned()
                } else if budget.weekday_weight <= EPSILON && record.manual_grants == 0 {
                    format!(
                        "今日权重为 0（休眠日），暂停至下一 24h 槽（当前 {:.1}%）",
                        window.used_percent
                    )
                } else if window.used_percent + EPSILON >= config.weekly_cap_percent
                    && record.manual_grants == 0
                {
                    format!(
                        "已达周目标上限 {:.1}%（当前 {:.1}%），暂停至周周期重置",
                        config.weekly_cap_percent, window.used_percent
                    )
                } else {
                    format!(
                        "已达第 {}/7 槽平滑阈值 {:.1}%（当前 {:.1}%，基线 {:.1}%），暂停至下一 24h 槽",
                        slot.slot_index + 1,
                        budget.stop_threshold_percent,
                        window.used_percent,
                        baseline
                    )
                };
                record.next_resume_at_ms = Some(
                    if window.limit_reached
                        || (window.used_percent + EPSILON >= config.weekly_cap_percent
                            && record.manual_grants == 0)
                    {
                        slot.reset_at_ms
                    } else {
                        slot.slot_end_ms
                    },
                );
                return EvaluationOutcome {
                    action: AccountAction::Pause,
                    reason: Some(reason),
                    budget: Some(budget),
                    slot: Some(slot),
                };
            }

            EvaluationOutcome {
                action: AccountAction::None,
                reason: None,
                budget: Some(budget),
                slot: Some(slot),
            }
        }
    }
}

#[must_use]
pub fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}
