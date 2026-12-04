use std::collections::{BTreeMap, HashMap};

use gateway_plugin_sdk::{
    ErrorCode, PluginFault,
    call::{
        data::{AccountFacts, AccountFactsQuery, QuotaDetails, QuotaFacts, QuotaFactsQuery},
        host::{
            LogLevel, LogRequest, LogResult, StateGetRequest, StateGetResult, StatePutRequest,
            StatePutResult,
        },
        middleware::{MiddlewareHeader, http::Version},
    },
    client::{HostClient, HttpBody, HttpFrame, HttpRequest, SessionError},
};
use serde::{Serialize, de::DeserializeOwned};
use serde_json::{Value, json};

const MAX_ADMIN_RESPONSE_BYTES: usize = 512 * 1024;
const BATCH_UPDATE_CHUNK_SIZE: usize = 100;

pub(crate) async fn get_state(
    host: &HostClient,
    namespace: &str,
    key: &str,
) -> Result<StateGetResult, PluginFault> {
    metadata(
        host,
        "host.state.get",
        &StateGetRequest {
            namespace: namespace.to_owned(),
            key: key.to_owned(),
        },
    )
    .await
    .map(|(result, _)| result)
}

pub(crate) async fn put_state(
    host: &HostClient,
    request: &StatePutRequest,
) -> Result<StatePutResult, PluginFault> {
    metadata(host, "host.state.put", request)
        .await
        .map(|(result, _)| result)
}

pub(crate) async fn log_event(
    host: &HostClient,
    event: &str,
    level: LogLevel,
    fields: BTreeMap<String, Value>,
) {
    let request = LogRequest {
        event: event.to_owned(),
        level,
        fields,
    };
    let _: Result<(LogResult, Vec<u8>), PluginFault> = metadata(host, "host.log", &request).await;
}

/// 分页拉取全部 OpenAI 账号基础事实（包含停用账号）。
///
/// # Errors
/// 宿主分页回调失败时返回错误。
pub(crate) async fn list_openai_accounts(
    host: &HostClient,
) -> Result<Vec<AccountFacts>, PluginFault> {
    let mut all = Vec::new();
    let mut cursor: Option<String> = None;
    for _ in 0..500 {
        let page = host
            .account_facts(AccountFactsQuery {
                provider_id: Some("openai".to_owned()),
                cursor,
                limit: 200,
            })
            .await?;
        all.extend(page.accounts);
        match page.next_cursor {
            Some(next) if !next.is_empty() => cursor = Some(next),
            _ => break,
        }
    }
    Ok(all)
}

/// 被动读取宿主缓存的账号额度详情，不发起上游网络请求。
///
/// # Errors
/// 宿主回调失败时返回错误。
pub(crate) async fn quota_details(
    host: &HostClient,
    account_id: &str,
) -> Result<QuotaDetails, PluginFault> {
    host.quota_details(QuotaFactsQuery {
        account_id: account_id.to_owned(),
    })
    .await
}

/// 仅由管理员在管理页主动点击时触发的上游额度刷新。
///
/// # Errors
/// 账号不支持刷新或上游查询失败时返回错误。
pub(crate) async fn refresh_account_quota(
    host: &HostClient,
    account_id: &str,
) -> Result<QuotaFacts, PluginFault> {
    host.refresh_account_quota(QuotaFactsQuery {
        account_id: account_id.to_owned(),
    })
    .await
}

/// 通过宿主内部 HTTP 分派调用 `/api/admin/accounts/batch-update` 批量启停账号。
///
/// # Errors
/// 任一批次返回非 2xx 状态或宿主分派失败时返回错误。
pub(crate) async fn batch_set_accounts_enabled(
    host: &HostClient,
    account_ids: &[String],
    enabled: bool,
) -> Result<(), PluginFault> {
    if account_ids.is_empty() {
        return Ok(());
    }
    for chunk in account_ids.chunks(BATCH_UPDATE_CHUNK_SIZE) {
        let payload = serde_json::to_vec(&json!({
            "accountIds": chunk,
            "enabled": enabled,
        }))
        .map_err(|_| PluginFault::new(ErrorCode::Fault, "编码批量更新账号请求失败"))?;

        let mut response = host
            .dispatch_http(HttpRequest {
                settings: Value::Null,
                method: "POST".to_owned(),
                uri: "/api/admin/accounts/batch-update".to_owned(),
                version: Version::Http11,
                headers: vec![MiddlewareHeader {
                    name: "content-type".to_owned(),
                    value: b"application/json".to_vec(),
                }],
                timeout_ms: Some(15_000),
                body: HttpBody::from_bytes(payload),
            })
            .await?;

        let body_bytes =
            read_and_close_http_body(&mut response.body, MAX_ADMIN_RESPONSE_BYTES).await?;
        if !(200..300).contains(&response.status) {
            let detail = String::from_utf8_lossy(&body_bytes);
            return Err(PluginFault::new(
                ErrorCode::Fault,
                format!(
                    "批量更新账号启用状态失败（HTTP {}）: {}",
                    response.status,
                    detail.chars().take(240).collect::<String>()
                ),
            ));
        }
    }
    Ok(())
}

/// 尽力读取宿主账号分组名称映射（用于管理页友好展示），失败时静默返回空映射。
pub(crate) async fn try_list_group_names(host: &HostClient) -> HashMap<String, String> {
    let Ok(mut response) = host
        .dispatch_http(HttpRequest {
            settings: Value::Null,
            method: "GET".to_owned(),
            uri: "/api/admin/groups".to_owned(),
            version: Version::Http11,
            headers: Vec::new(),
            timeout_ms: Some(5_000),
            body: HttpBody::empty(),
        })
        .await
    else {
        return HashMap::new();
    };

    let Ok(body) = read_and_close_http_body(&mut response.body, MAX_ADMIN_RESPONSE_BYTES).await
    else {
        return HashMap::new();
    };
    if !(200..300).contains(&response.status) {
        return HashMap::new();
    }
    let Ok(parsed) = serde_json::from_slice::<Value>(&body) else {
        return HashMap::new();
    };

    let mut names = HashMap::new();
    let candidates = parsed
        .pointer("/data/groups")
        .or_else(|| parsed.pointer("/data/items"))
        .or_else(|| parsed.get("data"))
        .or_else(|| parsed.get("groups"))
        .or_else(|| parsed.get("items"))
        .and_then(Value::as_array);
    if let Some(items) = candidates {
        for item in items {
            let id = item
                .get("id")
                .or_else(|| item.get("groupId"))
                .and_then(Value::as_str);
            let name = item.get("name").and_then(Value::as_str);
            if let (Some(id), Some(name)) = (id, name) {
                names.insert(id.to_owned(), name.to_owned());
            }
        }
    }
    names
}

async fn read_and_close_http_body(
    body: &mut HttpBody,
    limit: usize,
) -> Result<Vec<u8>, PluginFault> {
    let mut collected = Vec::new();
    while let Some(frame) = body.read().await? {
        if let HttpFrame::Data(chunk) = frame {
            let remaining = limit.saturating_sub(collected.len());
            if remaining == 0 {
                body.close().await?;
                break;
            }
            if chunk.len() <= remaining {
                collected.extend_from_slice(&chunk);
            } else {
                collected.extend_from_slice(&chunk[..remaining]);
                body.close().await?;
                break;
            }
        }
    }
    body.close().await?;
    Ok(collected)
}

async fn metadata<I, O>(
    host: &HostClient,
    method: &str,
    input: &I,
) -> Result<(O, Vec<u8>), PluginFault>
where
    I: Serialize,
    O: DeserializeOwned,
{
    let reply = host
        .call(
            method,
            serde_json::to_value(input).map_err(|_| invalid_callback())?,
            Vec::new(),
        )
        .await
        .map_err(SessionError::into_plugin_fault)?;
    let result = serde_json::from_value(reply.result).map_err(|_| invalid_callback())?;
    Ok((result, reply.payload))
}

fn invalid_callback() -> PluginFault {
    PluginFault::new(ErrorCode::Fault, "宿主回调返回了无效响应")
}
