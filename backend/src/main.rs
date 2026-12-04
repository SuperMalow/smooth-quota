use codex_proxy_plugin_smooth_quota::{PLUGIN_ID, config::PacerConfig, manifest, plugin};
use gateway_plugin_sdk::client::{PluginSession, SessionConfig, SessionError};

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let session = PluginSession::accept(
        tokio::io::stdin(),
        tokio::io::stdout(),
        SessionConfig::default(),
    )
    .await?;
    let manifest = manifest()?;
    if session.handshake().plugin_id != PLUGIN_ID
        || session.handshake().contributes != manifest.contributes
    {
        return Err(SessionError::Handshake.into());
    }
    let base_config =
        PacerConfig::from_handshake_value(&session.handshake().configuration).unwrap_or_default();
    session.run(plugin(base_config)?).await?;
    Ok(())
}
