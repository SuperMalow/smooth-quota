use std::collections::{BTreeMap, HashSet};

use chrono::Utc;
use gateway_plugin_sdk::{PluginFault, call::host::LogLevel, client::HostClient};
use serde::Serialize;
use serde_json::json;

use crate::config::PacerConfig;
use crate::host_calls;
use crate::pacing::{self, AccountAction};
use crate::state::{self, ReconcileSummary};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReconcileOutcome {
    pub skipped_by_throttle: bool,
    pub executed_at_ms: i64,
    pub summary: ReconcileSummary,
}

/// 执行一次完整的分钟级对账：
/// - `force = false`（来自宿主 30s 周期 `maintenance`）：按 `check_interval_minutes` 节流，未到间隔直接空返；
/// - `force = true`（来自管理页手动触发或策略变更后）：立即执行一轮完整对账。
///
/// # Errors
/// 宿主账号读取或状态保存失败时返回错误。
pub async fn run_reconcile(
    host: &HostClient,
    base_config: &PacerConfig,
    force: bool,
) -> Result<ReconcileOutcome, PluginFault> {
    let now_ms = Utc::now().timestamp_millis();
    let loaded = state::load_state(host).await?;
    let effective = loaded.state.effective_config(base_config);

    if !force
        && let Some(last_ms) = loaded.state.last_reconcile_at_ms
        && now_ms.saturating_sub(last_ms) < effective.check_interval_ms()
    {
        return Ok(ReconcileOutcome {
            skipped_by_throttle: true,
            executed_at_ms: now_ms,
            summary: loaded.state.last_reconcile_summary.unwrap_or_default(),
        });
    }

    let accounts = host_calls::list_openai_accounts(host).await?;
    let active_ids: HashSet<&str> = accounts.iter().map(|acc| acc.account_id.as_str()).collect();

    let mut next_state = loaded.state;
    // 清理已从宿主删除的账号残留记录
    next_state
        .accounts
        .retain(|account_id, _| active_ids.contains(account_id.as_str()));

    let mut to_pause: Vec<(String, String)> = Vec::new();
    let mut to_resume: Vec<(String, String)> = Vec::new();
    let mut summary = ReconcileSummary::default();

    for account in &accounts {
        let excluded = next_state.is_account_excluded(&account.account_id, &account.group_ids);
        if excluded {
            summary.skipped_excluded_count += 1;
            if let Some(record) = next_state.accounts.get_mut(&account.account_id) {
                if record.paused_by_plugin && !account.enabled {
                    to_resume.push((
                        account.account_id.clone(),
                        "账号或所属分组已剔除出插件管控，自动恢复启用".to_owned(),
                    ));
                } else if account.enabled && record.paused_by_plugin {
                    record.paused_by_plugin = false;
                    record.paused_at_ms = None;
                    record.pause_reason = None;
                }
            }
            continue;
        }

        summary.checked_accounts += 1;

        let details = match host_calls::quota_details(host, &account.account_id).await {
            Ok(details) => details,
            Err(_) => {
                summary.error_count += 1;
                continue;
            }
        };

        let weekly = pacing::select_weekly_window(&details);
        let record = next_state
            .accounts
            .entry(account.account_id.clone())
            .or_default();

        let evaluation = pacing::evaluate_account(
            &effective,
            record,
            account.enabled,
            weekly.as_ref(),
            details.observed_at_ms,
            now_ms,
            pacing::local_weekday_index,
        );

        match evaluation.action {
            AccountAction::Pause => {
                to_pause.push((
                    account.account_id.clone(),
                    evaluation
                        .reason
                        .unwrap_or_else(|| "达到当前 24h 槽平滑配额阈值，暂停使用".to_owned()),
                ));
            }
            AccountAction::Resume => {
                to_resume.push((
                    account.account_id.clone(),
                    evaluation
                        .reason
                        .unwrap_or_else(|| "进入新周期/新 24h 槽，恢复启用".to_owned()),
                ));
            }
            AccountAction::None => {}
        }
    }

    // 先执行恢复，再执行暂停；仅在宿主确认写入成功后更新插件所有权标记
    if !to_resume.is_empty() {
        let resume_ids: Vec<String> = to_resume.iter().map(|(id, _)| id.clone()).collect();
        match host_calls::batch_set_accounts_enabled(host, &resume_ids, true).await {
            Ok(()) => {
                summary.resumed_count = resume_ids.len();
                for (account_id, _reason) in &to_resume {
                    if let Some(record) = next_state.accounts.get_mut(account_id) {
                        record.paused_by_plugin = false;
                        record.paused_at_ms = None;
                        record.pause_reason = None;
                    }
                }
            }
            Err(_) => {
                summary.error_count += resume_ids.len();
            }
        }
    }

    if !to_pause.is_empty() {
        let pause_ids: Vec<String> = to_pause.iter().map(|(id, _)| id.clone()).collect();
        match host_calls::batch_set_accounts_enabled(host, &pause_ids, false).await {
            Ok(()) => {
                summary.paused_count = pause_ids.len();
                for (account_id, reason) in &to_pause {
                    let record = next_state.accounts.entry(account_id.clone()).or_default();
                    record.paused_by_plugin = true;
                    record.paused_at_ms = Some(now_ms);
                    record.pause_reason = Some(reason.clone());
                }
            }
            Err(_) => {
                summary.error_count += pause_ids.len();
            }
        }
    }

    next_state.last_reconcile_at_ms = Some(now_ms);
    next_state.last_reconcile_summary = Some(summary.clone());

    // 通过 CAS 更新；若并发期间发生管理页写入冲突，则把巡检结果合并到最新状态再保存
    if let Err(err) = state::save_state(host, &next_state, loaded.version).await {
        if err.code == gateway_plugin_sdk::ErrorCode::Conflict {
            let summary_clone = summary.clone();
            let accounts_snapshot = next_state.accounts.clone();
            let _ = state::update_state(host, |latest| {
                latest.last_reconcile_at_ms = Some(now_ms);
                latest.last_reconcile_summary = Some(summary_clone.clone());
                for (id, rec) in &accounts_snapshot {
                    let entry = latest.accounts.entry(id.clone()).or_default();
                    // 保留管理页可能刚递增的 manual_grants
                    let preserved_grants = entry.manual_grants.max(rec.manual_grants);
                    *entry = rec.clone();
                    entry.manual_grants = preserved_grants;
                }
                Ok(())
            })
            .await;
        } else {
            return Err(err);
        }
    }

    if summary.paused_count > 0 || summary.resumed_count > 0 || summary.error_count > 0 {
        let mut fields = BTreeMap::new();
        fields.insert("mode".to_owned(), json!(effective.mode.as_str()));
        fields.insert("checked".to_owned(), json!(summary.checked_accounts));
        fields.insert("paused".to_owned(), json!(summary.paused_count));
        fields.insert("resumed".to_owned(), json!(summary.resumed_count));
        fields.insert("errors".to_owned(), json!(summary.error_count));
        let level = if summary.error_count > 0 {
            LogLevel::Warn
        } else {
            LogLevel::Info
        };
        host_calls::log_event(host, "smooth_quota.reconcile", level, fields).await;
    }

    Ok(ReconcileOutcome {
        skipped_by_throttle: false,
        executed_at_ms: now_ms,
        summary,
    })
}
