pub mod app;
pub mod config;
pub mod host_calls;
pub mod management;
pub mod pacing;
pub mod reconcile;
pub mod state;

use gateway_plugin_sdk::Manifest;

pub const PLUGIN_ID: &str = "smooth-quota.smooth-quota";

/// 解析并规范化作者清单 `plugin.json`。
///
/// # Errors
/// 清单不符合 SDK 规范时返回错误。
pub fn manifest() -> Result<Manifest, gateway_plugin_sdk::ManifestError> {
    Manifest::from_author_slice(include_bytes!("../../plugin.json"))
}

pub use app::plugin;
