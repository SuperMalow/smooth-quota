use std::sync::Arc;

use gateway_plugin_sdk::client::{
    AuthorError, ComposedPlugin, Empty, PluginBuilder, TypedReply, methods,
};

use crate::{config::PacerConfig, management, reconcile};

/// 通过公开 SDK 组装平滑周限调度插件（仅挂载 maintenance 与 management）。
///
/// # Errors
/// 清单与处理器声明不一致时返回错误。
pub fn plugin(base_config: PacerConfig) -> Result<ComposedPlugin, AuthorError> {
    let config = Arc::new(base_config);
    let reconcile_config = Arc::clone(&config);
    let management_config = Arc::clone(&config);

    PluginBuilder::from_json(include_bytes!("../../plugin.json"))?
        .on(methods::RECONCILE, move |call| {
            let cfg = Arc::clone(&reconcile_config);
            async move {
                let _ = reconcile::run_reconcile(&call.host, &cfg, false).await?;
                Ok(TypedReply::new(Empty {}))
            }
        })?
        .management(management::registration(), move |call| {
            let cfg = Arc::clone(&management_config);
            async move { management::handle(&cfg, call).await }
        })?
        .build()
}
