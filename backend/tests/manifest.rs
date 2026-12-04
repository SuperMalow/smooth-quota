use codex_proxy_plugin_smooth_quota::{
    PLUGIN_ID,
    config::{PacerConfig, PacingMode},
    manifest, plugin,
};
use gateway_plugin_sdk::Capability;

#[test]
fn author_manifest_normalizes_and_builds_plugin() {
    let normalized = manifest().expect("author manifest must validate against SDK");
    assert_eq!(
        normalized.plugin_id().expect("plugin_id must be valid"),
        PLUGIN_ID
    );
    assert!(
        normalized
            .contributes
            .contains_key(&Capability::Maintenance)
    );
    assert!(normalized.contributes.contains_key(&Capability::Management));
    assert!(!normalized.contributes.contains_key(&Capability::Observer));
    assert!(!normalized.contributes.contains_key(&Capability::Scheduler));

    let composed = plugin(PacerConfig::default()).expect("plugin builder must match manifest");
    let _ = composed;
}

#[test]
fn default_configuration_schema_deserializes() {
    let raw: serde_json::Value =
        serde_json::from_slice(include_bytes!("../../plugin.json")).expect("valid json");
    let props = raw["configurationSchema"]["properties"]
        .as_object()
        .expect("properties object");
    let mut defaults = serde_json::Map::new();
    for (k, v) in props {
        if let Some(d) = v.get("default") {
            defaults.insert(k.clone(), d.clone());
        }
    }
    let cfg = PacerConfig::from_handshake_value(&serde_json::Value::Object(defaults))
        .expect("defaults must parse into valid PacerConfig");
    assert!(cfg.enabled);
    assert_eq!(cfg.mode, PacingMode::SixDay);
    assert_eq!(cfg.check_interval_minutes, 1);
    assert!((cfg.weekly_cap_percent - 95.0).abs() < 1e-6);
    assert!((cfg.daily_hard_cap_percent - 25.0).abs() < 1e-6);
}
