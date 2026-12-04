# Smooth Quota — Codex Proxy RS 平滑周限调度插件

面向 [`zyycn/codex-proxy-rs`](https://github.com/zyycn/codex-proxy-rs) 插件系统的防风控插件。将每个 OpenAI 账号独立的 7 天周限平滑分配到各 24 小时槽中，达标后自动关闭账号并在下一槽（或周周期重置时）自动重新开启；同时提供独立管理页面支持**手动强制开启（每次追加 +1 天平滑额度）**与**按账号/分组剔除管控**。

## 核心设计

- **挂载能力**：仅使用 `maintenance` v1（分钟级节流巡检，零请求热路径开销）与 `management` v2（iframe 管理页与管理接口）。
- **纯被动额度观测**：巡检仅读取宿主本地缓存 `call.host.quota_details`，不自动向 OpenAI 发起额外上游探测；仅管理页提供手动按需刷新按钮。
- **真实启停与所有权防误伤**：通过 `HostClient::dispatch_http` 调用 `/api/admin/accounts/batch-update` 真实切换 `enabled`，并在插件私有状态 `host.state`（命名空间 `pacer`）严格记录 `pausedByPlugin`，绝不误开启管理员手动禁用的账号。
- **按账号独立 24h 槽天然错峰**：按每个账号自身的 `reset_at_ms` 倒推 7 个连续 24 小时槽，不扎堆零点批量启停。
- **4 种平滑模式（按本机系统时间匹配星期几）**：
  - `5d`（5 天工作日模式）：前 5 槽平摊周限，周末权重 `0.3`，允许提前用完。
  - `6d`（6 天平衡模式，默认）：工作日 `1.0` / 周末 `0.5`，前 6 槽平滑，第 7 槽收尾。
  - `7d`（7 天均衡模式）：7 天等权均匀平摊。
  - `custom`（自定义模式）：自由配置周一至周日 7 天各自权重（支持 `0` 表示休眠日）与目标天数 `1–7`。
- **人工干预护栏**：
  - **强制开启 (+1 天平滑额度)**：立即可用且继续受平滑护栏约束，每次点击追加 1 份当前基准平滑额度，可叠加；进入下一 24h 槽自动清零。
  - **剔除管控**：按单个账号或账号分组剔除出插件管理，被剔除的已暂停账号同步恢复启用。
  - **一键恢复全部暂停号**：批量恢复所有由本插件暂停的账号并关闭自动暂停开关，便于停用或卸载前安全归还控制权。

## 本地测试与构建

```bash
# 格式化检查与测试（若本机 Rust 版本低于 SDK 声明的 MSRV，可加 --ignore-rust-version）
cargo test --manifest-path backend/Cargo.toml

# Clippy 静态检查
cargo clippy --manifest-path backend/Cargo.toml --all-targets --all-features -- -D warnings

# 打包为可上传到线上 codex-proxy-rs 的 .tar.gz 插件包（目标平台示例：Linux x86_64）
bash scripts/package.sh x86_64-unknown-linux-gnu
```

## GitHub Actions 自动打包与安装

仓库已内置 [ci.yml](.github/workflows/ci.yml) 与 [release.yml](.github/workflows/release.yml)，推送与 `plugin.json` 中 `version` 一致的标签（如 `v0.1.0`）后会自动编译打包 `x86_64-unknown-linux-gnu`、`aarch64-unknown-linux-gnu`、`aarch64-apple-darwin` 三个平台的 `.tar.gz` 与 `.sha256` 并发布到 GitHub Release：

```bash
git tag v0.1.0
git push origin v0.1.0
```

发布完成后，在 `codex-proxy-rs` 后台 **插件管理 → 安装** 中可直接选择：
- **GitHub 安装**：填写 `SuperMalow/smooth-quota`（标签留空即拉取最新稳定版，或填 `v0.1.0`）；或
- **上传包**：从 Release 页面下载对应 `x86_64-unknown-linux-gnu.tar.gz` 后本地上传。

所有配置项均带默认值，安装后即可直接启用并在侧边栏打开「平滑周限调度」管理页。
