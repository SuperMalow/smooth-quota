use std::collections::BTreeMap;

use gateway_plugin_sdk::{ErrorCode, PluginFault, call::host::StatePutRequest, client::HostClient};
use serde::{Deserialize, Serialize};

use crate::config::PacerConfig;
use crate::host_calls;

pub const STATE_NAMESPACE: &str = "pacer";
pub const STATE_KEY: &str = "state";
const MAX_CAS_ATTEMPTS: usize = 4;

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PacerState {
    #[serde(default)]
    pub policy_override: Option<PacerConfig>,
    #[serde(default)]
    pub excluded_account_ids: Vec<String>,
    #[serde(default)]
    pub excluded_group_ids: Vec<String>,
    #[serde(default)]
    pub last_reconcile_at_ms: Option<i64>,
    #[serde(default)]
    pub last_reconcile_summary: Option<ReconcileSummary>,
    #[serde(default)]
    pub accounts: BTreeMap<String, AccountPacerRecord>,
}

impl PacerState {
    #[must_use]
    pub fn effective_config(&self, base: &PacerConfig) -> PacerConfig {
        self.policy_override.clone().unwrap_or_else(|| base.clone())
    }

    #[must_use]
    pub fn is_account_excluded(&self, account_id: &str, group_ids: &[String]) -> bool {
        self.excluded_account_ids.iter().any(|id| id == account_id)
            || group_ids
                .iter()
                .any(|gid| self.excluded_group_ids.iter().any(|id| id == gid))
    }

    pub fn set_account_excluded(&mut self, account_id: &str, excluded: bool) {
        if excluded {
            if !self.excluded_account_ids.iter().any(|id| id == account_id) {
                self.excluded_account_ids.push(account_id.to_owned());
                self.excluded_account_ids.sort();
            }
        } else {
            self.excluded_account_ids.retain(|id| id != account_id);
        }
    }

    pub fn set_group_excluded(&mut self, group_id: &str, excluded: bool) {
        if excluded {
            if !self.excluded_group_ids.iter().any(|id| id == group_id) {
                self.excluded_group_ids.push(group_id.to_owned());
                self.excluded_group_ids.sort();
            }
        } else {
            self.excluded_group_ids.retain(|id| id != group_id);
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReconcileSummary {
    pub checked_accounts: usize,
    pub paused_count: usize,
    pub resumed_count: usize,
    pub skipped_excluded_count: usize,
    pub error_count: usize,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountPacerRecord {
    #[serde(default)]
    pub cycle_reset_at_ms: Option<i64>,
    #[serde(default)]
    pub slot_index: Option<u8>,
    #[serde(default)]
    pub slot_start_ms: Option<i64>,
    #[serde(default)]
    pub slot_end_ms: Option<i64>,
    #[serde(default)]
    pub baseline_used_percent: Option<f64>,
    #[serde(default)]
    pub manual_grants: u32,
    #[serde(default)]
    pub paused_by_plugin: bool,
    #[serde(default)]
    pub paused_at_ms: Option<i64>,
    #[serde(default)]
    pub pause_reason: Option<String>,
    #[serde(default)]
    pub next_resume_at_ms: Option<i64>,
    #[serde(default)]
    pub last_observed_at_ms: Option<i64>,
    #[serde(default)]
    pub last_used_percent: Option<f64>,
    #[serde(default)]
    pub window_key: Option<String>,
}

pub struct LoadedState {
    pub state: PacerState,
    pub version: Option<u64>,
}

/// 读取插件持久化状态；首次尚无记录时返回空默认状态。
///
/// # Errors
/// 宿主状态读取或反序列化失败时返回错误。
pub async fn load_state(host: &HostClient) -> Result<LoadedState, PluginFault> {
    let result = host_calls::get_state(host, STATE_NAMESPACE, STATE_KEY).await?;
    let Some(record) = result.record else {
        return Ok(LoadedState {
            state: PacerState::default(),
            version: None,
        });
    };
    let state: PacerState = serde_json::from_value(record.value).map_err(|err| {
        PluginFault::new(ErrorCode::Fault, format!("插件状态反序列化失败: {err}"))
    })?;
    Ok(LoadedState {
        state,
        version: Some(record.version),
    })
}

/// 使用精确 CAS 版本保存状态。
///
/// # Errors
/// 宿主写入或版本冲突时返回错误。
pub async fn save_state(
    host: &HostClient,
    state: &PacerState,
    expected_version: Option<u64>,
) -> Result<u64, PluginFault> {
    let value = serde_json::to_value(state)
        .map_err(|err| PluginFault::new(ErrorCode::Fault, format!("插件状态序列化失败: {err}")))?;
    let result = host_calls::put_state(
        host,
        &StatePutRequest {
            namespace: STATE_NAMESPACE.to_owned(),
            key: STATE_KEY.to_owned(),
            value,
            expected_version,
        },
    )
    .await?;
    Ok(result.version)
}

/// 以乐观锁重试方式原子修改并提交插件状态。
///
/// # Errors
/// 超过最大 CAS 重试次数或宿主回调失败时返回错误。
pub async fn update_state<F, R>(
    host: &HostClient,
    mut mutate: F,
) -> Result<(PacerState, R), PluginFault>
where
    F: FnMut(&mut PacerState) -> Result<R, PluginFault>,
{
    for attempt in 0..MAX_CAS_ATTEMPTS {
        let mut loaded = load_state(host).await?;
        let output = mutate(&mut loaded.state)?;
        match save_state(host, &loaded.state, loaded.version).await {
            Ok(_) => return Ok((loaded.state, output)),
            Err(err) if err.code == ErrorCode::Conflict && attempt + 1 < MAX_CAS_ATTEMPTS => {
                continue;
            }
            Err(err) => return Err(err),
        }
    }
    Err(PluginFault::new(
        ErrorCode::Conflict,
        "状态并发冲突，请稍后重试",
    ))
}
