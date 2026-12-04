use super::response::JSON_CONTENT_TYPE;
use gateway_plugin_sdk::call::management::{
    ManagementPage, ManagementRegistration, ManagementResource, ManagementRoute,
};

pub(crate) fn registration() -> ManagementRegistration {
    let get = |path: &str| ManagementRoute {
        method: "GET".to_owned(),
        path: path.to_owned(),
        request_content_types: Vec::new(),
        response_content_types: vec![JSON_CONTENT_TYPE.to_owned()],
    };
    let post = |path: &str| ManagementRoute {
        method: "POST".to_owned(),
        path: path.to_owned(),
        request_content_types: vec![JSON_CONTENT_TYPE.to_owned()],
        response_content_types: vec![JSON_CONTENT_TYPE.to_owned()],
    };

    ManagementRegistration {
        routes: vec![
            get("api/overview"),
            post("api/config"),
            post("api/reconcile"),
            post("api/accounts/force-enable"),
            post("api/accounts/exclude"),
            post("api/accounts/refresh-quota"),
            post("api/accounts/restore-all"),
        ],
        resources: ["web/index.html", "web/app.js", "web/app.css"]
            .into_iter()
            .map(|path| ManagementResource {
                path: path.to_owned(),
                public: path == "web/app.css",
            })
            .collect(),
        pages: vec![ManagementPage {
            id: "smooth-quota".to_owned(),
            title: "平滑周限调度".to_owned(),
            description: Some(
                "按 5/6/7 天与自定义周权重平滑管控 OpenAI 7 天周限，支持强制追加单日额度与免控管理"
                    .to_owned(),
            ),
            entry: "web/index.html".to_owned(),
            icon: None,
        }],
        callbacks: Vec::new(),
    }
}
