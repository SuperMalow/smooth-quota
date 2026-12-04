use std::collections::{BTreeMap, HashMap};

use chrono::Utc;
use gateway_plugin_sdk::{
    PluginFault,
    call::{
        host::LogLevel,
        management::{ManagementRequest, ManagementResponse},
    },
    client::{HostClient, TypedCall, TypedReply},
};
use serde::{Deserialize, Serialize};
use serde_json::json;

use super::response::{ApiError, ApiResult, json_reply};
use crate::{
    config::PacerConfig,
    host_calls,
    pacing::{self, CyclePosition, round2},
    reconcile,
    state::{self, ReconcileSummary},
};

const MAXIMUM_BODY_BYTES: usize = 256 * 1024;

pub(crate) async fn handle(
    base_config: &PacerConfig,
    call: TypedCall<ManagementRequest>,
) -> Result<TypedReply<ManagementResponse>, PluginFault> {
    route(base_config, call).await.or_else(ApiError::into_reply)
}

async fn route(base_config: &PacerConfig, call: TypedCall<ManagementRequest>) -> ApiResult {
    if !call.request.query.is_empty() {
        return Err(ApiError::invalid("此接口不支持查询参数"));
    }
    if call.payload.len() > MAXIMUM_BODY_BYTES {
        return Err(ApiError::invalid("请求正文超过限制"));
    }
    match (call.request.method.as_str(), call.request.path.as_str()) {
        ("GET", "api/overview") => overview(&call.host, base_config).await,
        ("POST", "api/config") => save_config(&call.host, base_config, &call.payload).await,
        ("POST", "api/reconcile") => {
            let outcome = reconcile::run_reconcile(&call.host, base_config, true).await?;
            json_reply(&outcome)
        }
        ("POST", "api/accounts/force-enable") => {
            force_enable_account(&call.host, base_config, &call.payload).await
        }
        ("POST", "api/accounts/exclude") => set_excluded(&call.host, &call.payload).await,
        ("POST", "api/accounts/refresh-quota") => refresh_quota(&call.host, &call.payload).await,
        ("POST", "api/accounts/restore-all") => {
            restore_all_paused(&call.host, base_config, &call.payload).await
        }
        _ => Err(ApiError::new(404, "not_found", "未找到插件管理接口")),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct OverviewResponse {
    now_ms: i64,
    config: PacerConfig,
    has_policy_override: bool,
    last_reconcile_at_ms: Option<i64>,
    last_reconcile_summary: Option<ReconcileSummary>,
    excluded_account_ids: Vec<String>,
    excluded_group_ids: Vec<String>,
    groups: Vec<GroupSummaryView>,
    counts: OverviewCounts,
    accounts: Vec<AccountOverviewItem>,
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct OverviewCounts {
    total: usize,
    active: usize,
    paused_by_plugin: usize,
    boosted: usize,
    excluded: usize,
    disabled_by_admin: usize,
    no_weekly_quota: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GroupSummaryView {
    id: String,
    name: String,
    account_count: usize,
    excluded: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AccountOverviewItem {
    account_id: String,
    name: String,
    email: Option<String>,
    group_ids: Vec<String>,
    group_names: Vec<String>,
    host_enabled: bool,
    excluded: bool,
    excluded_by_account: bool,
    excluded_by_group: bool,
    status: &'static str,
    weekly_window: Option<WeeklyWindowView>,
    slot: Option<SlotBudgetView>,
    paused_at_ms: Option<i64>,
    pause_reason: Option<String>,
    next_resume_at_ms: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct WeeklyWindowView {
    key: String,
    label: String,
    used_percent: f64,
    reset_at_ms: i64,
    limit_reached: bool,
    observed_at_ms: Option<i64>,
    cycle_expired: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SlotBudgetView {
    slot_number: u8,
    slot_start_ms: i64,
    slot_end_ms: i64,
    weekday_index: usize,
    weekday_weight: f64,
    baseline_used_percent: f64,
    base_allowance_percent: f64,
    grant_step_percent: f64,
    manual_grants: u32,
    stop_threshold_percent: f64,
    remaining_in_slot_percent: f64,
}

async fn overview(host: &HostClient, base_config: &PacerConfig) -> ApiResult {
    let now_ms = Utc::now().timestamp_millis();
    let loaded = state::load_state(host).await?;
    let pacer_state = loaded.state;
    let effective = pacer_state.effective_config(base_config);
    let accounts = host_calls::list_openai_accounts(host).await?;
    let group_names = host_calls::try_list_group_names(host).await;

    let mut group_counts: BTreeMap<String, usize> = BTreeMap::new();
    for id in &pacer_state.excluded_group_ids {
        group_counts.entry(id.clone()).or_insert(0);
    }
    for acc in &accounts {
        for gid in &acc.group_ids {
            *group_counts.entry(gid.clone()).or_insert(0) += 1;
        }
    }
    for gid in group_names.keys() {
        group_counts.entry(gid.clone()).or_insert(0);
    }

    let groups: Vec<GroupSummaryView> = group_counts
        .into_iter()
        .map(|(id, account_count)| {
            let excluded = pacer_state.excluded_group_ids.iter().any(|x| x == &id);
            let name = group_names.get(&id).cloned().unwrap_or_else(|| id.clone());
            GroupSummaryView {
                id,
                name,
                account_count,
                excluded,
            }
        })
        .collect();

    let mut counts = OverviewCounts {
        total: accounts.len(),
        ..OverviewCounts::default()
    };
    let mut items = Vec::with_capacity(accounts.len());

    for account in accounts {
        let excluded_by_account = pacer_state
            .excluded_account_ids
            .iter()
            .any(|id| id == &account.account_id);
        let excluded_by_group = account
            .group_ids
            .iter()
            .any(|gid| pacer_state.excluded_group_ids.iter().any(|id| id == gid));
        let excluded = excluded_by_account || excluded_by_group;

        let record = pacer_state
            .accounts
            .get(&account.account_id)
            .cloned()
            .unwrap_or_default();

        let details = host_calls::quota_details(host, &account.account_id)
            .await
            .ok();
        let observed_at_ms = details.as_ref().and_then(|d| d.observed_at_ms);
        let weekly = details.as_ref().and_then(pacing::select_weekly_window);

        let mut slot_view = None;
        let weekly_view = weekly.as_ref().map(|win| {
            let pos = pacing::compute_cycle_position(win.reset_at_ms, now_ms);
            let cycle_expired = matches!(pos, CyclePosition::Expired);
            if let CyclePosition::Active(slot) = pos {
                let same_slot = record.cycle_reset_at_ms == Some(slot.reset_at_ms)
                    && record.slot_index == Some(slot.slot_index);
                let baseline = if same_slot {
                    record
                        .baseline_used_percent
                        .unwrap_or(win.used_percent)
                        .min(win.used_percent)
                } else {
                    win.used_percent
                };
                let grants = if same_slot { record.manual_grants } else { 0 };
                let budget = pacing::compute_slot_budget(
                    &effective,
                    slot,
                    baseline,
                    grants,
                    pacing::local_weekday_index,
                );
                let remaining = (budget.stop_threshold_percent - win.used_percent).max(0.0);
                slot_view = Some(SlotBudgetView {
                    slot_number: slot.slot_index + 1,
                    slot_start_ms: slot.slot_start_ms,
                    slot_end_ms: slot.slot_end_ms,
                    weekday_index: budget.weekday_index,
                    weekday_weight: budget.weekday_weight,
                    baseline_used_percent: round2(baseline),
                    base_allowance_percent: budget.base_allowance_percent,
                    grant_step_percent: budget.grant_step_percent,
                    manual_grants: grants,
                    stop_threshold_percent: budget.stop_threshold_percent,
                    remaining_in_slot_percent: round2(remaining),
                });
            }
            WeeklyWindowView {
                key: win.key.clone(),
                label: win.label.clone(),
                used_percent: round2(win.used_percent),
                reset_at_ms: win.reset_at_ms,
                limit_reached: win.limit_reached,
                observed_at_ms,
                cycle_expired,
            }
        });

        let status = if excluded {
            counts.excluded += 1;
            "excluded"
        } else if !account.enabled && record.paused_by_plugin {
            counts.paused_by_plugin += 1;
            "paused_by_plugin"
        } else if !account.enabled {
            counts.disabled_by_admin += 1;
            "disabled_by_admin"
        } else if weekly_view.is_none() {
            counts.no_weekly_quota += 1;
            "no_weekly_quota"
        } else if slot_view.as_ref().is_some_and(|s| s.manual_grants > 0) {
            counts.boosted += 1;
            counts.active += 1;
            "boosted"
        } else {
            counts.active += 1;
            "active"
        };

        let resolved_group_names = resolve_group_names(&account.group_ids, &group_names);
        items.push(AccountOverviewItem {
            account_id: account.account_id,
            name: account.name,
            email: account.email,
            group_ids: account.group_ids,
            group_names: resolved_group_names,
            host_enabled: account.enabled,
            excluded,
            excluded_by_account,
            excluded_by_group,
            status,
            weekly_window: weekly_view,
            slot: slot_view,
            paused_at_ms: record.paused_at_ms,
            pause_reason: record.pause_reason,
            next_resume_at_ms: record.next_resume_at_ms,
        });
    }

    // 暂停中排前面方便操作，其余按名称排序
    items.sort_by(|a, b| {
        status_sort_rank(a.status)
            .cmp(&status_sort_rank(b.status))
            .then_with(|| a.name.cmp(&b.name))
            .then_with(|| a.account_id.cmp(&b.account_id))
    });

    json_reply(&OverviewResponse {
        now_ms,
        config: effective,
        has_policy_override: pacer_state.policy_override.is_some(),
        last_reconcile_at_ms: pacer_state.last_reconcile_at_ms,
        last_reconcile_summary: pacer_state.last_reconcile_summary,
        excluded_account_ids: pacer_state.excluded_account_ids,
        excluded_group_ids: pacer_state.excluded_group_ids,
        groups,
        counts,
        accounts: items,
    })
}

fn resolve_group_names(group_ids: &[String], map: &HashMap<String, String>) -> Vec<String> {
    group_ids
        .iter()
        .map(|gid| map.get(gid).cloned().unwrap_or_else(|| gid.clone()))
        .collect()
}

fn status_sort_rank(status: &str) -> u8 {
    match status {
        "paused_by_plugin" => 0,
        "boosted" => 1,
        "active" => 2,
        "no_weekly_quota" => 3,
        "excluded" => 4,
        "disabled_by_admin" => 5,
        _ => 6,
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SaveConfigRequest {
    #[serde(default)]
    reset_to_default: bool,
    config: Option<PacerConfig>,
    #[serde(default = "default_true")]
    reconcile_now: bool,
}

const fn default_true() -> bool {
    true
}

async fn save_config(host: &HostClient, base_config: &PacerConfig, payload: &[u8]) -> ApiResult {
    let req: SaveConfigRequest = serde_json::from_slice(payload)
        .map_err(|err| ApiError::invalid(format!("配置请求 JSON 无效: {err}")))?;

    if !req.reset_to_default {
        let Some(ref cfg) = req.config else {
            return Err(ApiError::invalid("缺少 config 字段"));
        };
        cfg.validate().map_err(ApiError::invalid)?;
    }

    let (saved_state, ()) = state::update_state(host, |s| {
        if req.reset_to_default {
            s.policy_override = None;
        } else {
            s.policy_override = req.config.clone();
        }
        Ok(())
    })
    .await?;

    let effective = saved_state.effective_config(base_config);
    let reconcile_outcome = if req.reconcile_now {
        Some(reconcile::run_reconcile(host, base_config, true).await?)
    } else {
        None
    };

    json_reply(&json!({
        "config": effective,
        "hasPolicyOverride": saved_state.policy_override.is_some(),
        "reconcile": reconcile_outcome,
    }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ForceEnableRequest {
    account_id: String,
}

async fn force_enable_account(
    host: &HostClient,
    base_config: &PacerConfig,
    payload: &[u8],
) -> ApiResult {
    let req: ForceEnableRequest = serde_json::from_slice(payload)
        .map_err(|err| ApiError::invalid(format!("请求 JSON 无效: {err}")))?;
    let account_id = req.account_id.trim().to_owned();
    if account_id.is_empty() {
        return Err(ApiError::invalid("accountId 不能为空"));
    }

    let now_ms = Utc::now().timestamp_millis();
    let details = host_calls::quota_details(host, &account_id).await.ok();
    let weekly = details.as_ref().and_then(pacing::select_weekly_window);

    // 先启用宿主账号，确保请求立即可用
    host_calls::batch_set_accounts_enabled(host, std::slice::from_ref(&account_id), true).await?;

    let (_, result_view) = state::update_state(host, |s| {
        let effective = s.effective_config(base_config);
        let record = s.accounts.entry(account_id.clone()).or_default();
        record.paused_by_plugin = false;
        record.paused_at_ms = None;
        record.pause_reason = None;

        let mut new_threshold = None;
        let mut grant_step = None;

        if let Some(ref win) = weekly
            && let CyclePosition::Active(slot) =
                pacing::compute_cycle_position(win.reset_at_ms, now_ms)
        {
            let same_slot = record.cycle_reset_at_ms == Some(slot.reset_at_ms)
                && record.slot_index == Some(slot.slot_index);
            if !same_slot {
                record.cycle_reset_at_ms = Some(slot.reset_at_ms);
                record.slot_index = Some(slot.slot_index);
                record.slot_start_ms = Some(slot.slot_start_ms);
                record.slot_end_ms = Some(slot.slot_end_ms);
                record.baseline_used_percent = Some(win.used_percent);
                record.manual_grants = 0;
            }
            let baseline = *record.baseline_used_percent.get_or_insert(win.used_percent);

            // 每次点击追加 1 天平滑额度；若此前因分钟级溢出导致单次 +1 仍未超过当前已用，
            // 则把基线校正到当前已用前至少确保本次追加真正释放出额外额度空间（上限 100%）。
            record.manual_grants = record.manual_grants.saturating_add(1);
            let mut budget = pacing::compute_slot_budget(
                &effective,
                slot,
                baseline,
                record.manual_grants,
                pacing::local_weekday_index,
            );
            while budget.stop_threshold_percent <= win.used_percent + 0.1
                && budget.stop_threshold_percent < 100.0
                && record.manual_grants < 20
            {
                record.manual_grants = record.manual_grants.saturating_add(1);
                budget = pacing::compute_slot_budget(
                    &effective,
                    slot,
                    baseline,
                    record.manual_grants,
                    pacing::local_weekday_index,
                );
            }
            new_threshold = Some(budget.stop_threshold_percent);
            grant_step = Some(budget.grant_step_percent);
        } else {
            record.manual_grants = record.manual_grants.saturating_add(1);
        }

        Ok((record.manual_grants, new_threshold, grant_step))
    })
    .await?;

    let mut fields = BTreeMap::new();
    fields.insert("account_id".to_owned(), json!(account_id));
    fields.insert("manual_grants".to_owned(), json!(result_view.0));
    fields.insert("stop_threshold_percent".to_owned(), json!(result_view.1));
    host_calls::log_event(host, "smooth_quota.force_enable", LogLevel::Info, fields).await;

    json_reply(&json!({
        "accountId": account_id,
        "manualGrants": result_view.0,
        "stopThresholdPercent": result_view.1,
        "grantStepPercent": result_view.2,
    }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SetExcludedRequest {
    account_id: Option<String>,
    group_id: Option<String>,
    excluded: bool,
}

async fn set_excluded(host: &HostClient, payload: &[u8]) -> ApiResult {
    let req: SetExcludedRequest = serde_json::from_slice(payload)
        .map_err(|err| ApiError::invalid(format!("请求 JSON 无效: {err}")))?;

    let account_id = req
        .account_id
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty());
    let group_id = req
        .group_id
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty());

    if account_id.is_none() && group_id.is_none() {
        return Err(ApiError::invalid("必须提供 accountId 或 groupId 之一"));
    }

    // 若剔除管控，找出受影响且当前由插件暂停的账号并立即恢复启用
    let mut resume_ids = Vec::new();
    if req.excluded {
        let loaded = state::load_state(host).await?;
        if let Some(ref aid) = account_id
            && loaded
                .state
                .accounts
                .get(aid)
                .is_some_and(|r| r.paused_by_plugin)
        {
            resume_ids.push(aid.clone());
        }
        if let Some(ref gid) = group_id {
            let accounts = host_calls::list_openai_accounts(host).await?;
            for acc in accounts {
                if acc.group_ids.iter().any(|g| g == gid)
                    && loaded
                        .state
                        .accounts
                        .get(&acc.account_id)
                        .is_some_and(|r| r.paused_by_plugin)
                    && !resume_ids.iter().any(|id| id == &acc.account_id)
                {
                    resume_ids.push(acc.account_id);
                }
            }
        }
        if !resume_ids.is_empty() {
            host_calls::batch_set_accounts_enabled(host, &resume_ids, true).await?;
        }
    }

    let (saved_state, ()) = state::update_state(host, |s| {
        if let Some(ref aid) = account_id {
            s.set_account_excluded(aid, req.excluded);
        }
        if let Some(ref gid) = group_id {
            s.set_group_excluded(gid, req.excluded);
        }
        for id in &resume_ids {
            if let Some(rec) = s.accounts.get_mut(id) {
                rec.paused_by_plugin = false;
                rec.paused_at_ms = None;
                rec.pause_reason = None;
            }
        }
        Ok(())
    })
    .await?;

    json_reply(&json!({
        "excludedAccountIds": saved_state.excluded_account_ids,
        "excludedGroupIds": saved_state.excluded_group_ids,
        "resumedAccountIds": resume_ids,
    }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RefreshQuotaRequest {
    account_id: String,
}

async fn refresh_quota(host: &HostClient, payload: &[u8]) -> ApiResult {
    let req: RefreshQuotaRequest = serde_json::from_slice(payload)
        .map_err(|err| ApiError::invalid(format!("请求 JSON 无效: {err}")))?;
    let account_id = req.account_id.trim();
    if account_id.is_empty() {
        return Err(ApiError::invalid("accountId 不能为空"));
    }
    let facts = host_calls::refresh_account_quota(host, account_id).await?;
    json_reply(&facts)
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct RestoreAllRequest {
    #[serde(default = "default_true")]
    disable_pacing: bool,
}

async fn restore_all_paused(
    host: &HostClient,
    base_config: &PacerConfig,
    payload: &[u8],
) -> ApiResult {
    let req: RestoreAllRequest = if payload.is_empty() {
        RestoreAllRequest {
            disable_pacing: true,
        }
    } else {
        serde_json::from_slice(payload)
            .map_err(|err| ApiError::invalid(format!("请求 JSON 无效: {err}")))?
    };

    let loaded = state::load_state(host).await?;
    let paused_ids: Vec<String> = loaded
        .state
        .accounts
        .iter()
        .filter(|(_, rec)| rec.paused_by_plugin)
        .map(|(id, _)| id.clone())
        .collect();

    if !paused_ids.is_empty() {
        host_calls::batch_set_accounts_enabled(host, &paused_ids, true).await?;
    }

    let (_, ()) = state::update_state(host, |s| {
        for id in &paused_ids {
            if let Some(rec) = s.accounts.get_mut(id) {
                rec.paused_by_plugin = false;
                rec.paused_at_ms = None;
                rec.pause_reason = None;
            }
        }
        if req.disable_pacing {
            let mut next = s.effective_config(base_config);
            next.enabled = false;
            s.policy_override = Some(next);
        }
        Ok(())
    })
    .await?;

    let mut fields = BTreeMap::new();
    fields.insert("restored_count".to_owned(), json!(paused_ids.len()));
    fields.insert("disable_pacing".to_owned(), json!(req.disable_pacing));
    host_calls::log_event(host, "smooth_quota.restore_all", LogLevel::Info, fields).await;

    json_reply(&json!({
        "restoredCount": paused_ids.len(),
        "restoredAccountIds": paused_ids,
        "pacingDisabled": req.disable_pacing,
    }))
}
