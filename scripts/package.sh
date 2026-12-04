#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="${1:-$(rustc -vV | awk '/^host: / {print $2}')}"
PLUGIN_CLI="${PLUGIN_CLI:-cpr-plugin}"
EXTRA_CARGO_FLAGS="${EXTRA_CARGO_FLAGS:-}"

case "$TARGET" in
  x86_64-unknown-linux-gnu|aarch64-unknown-linux-gnu|aarch64-apple-darwin) ;;
  *)
    echo "不支持的插件目标平台：$TARGET（支持 x86_64-unknown-linux-gnu / aarch64-unknown-linux-gnu / aarch64-apple-darwin）" >&2
    exit 1
    ;;
esac

echo "[1/2] 编译插件二进制（target: $TARGET）..."
# shellcheck disable=SC2086
cargo build \
  --release \
  --locked \
  --target "$TARGET" \
  --manifest-path "$ROOT_DIR/backend/Cargo.toml" \
  $EXTRA_CARGO_FLAGS

BINARY_PATH="$ROOT_DIR/backend/target/$TARGET/release/codex-proxy-plugin-smooth-quota"

if ! command -v "$PLUGIN_CLI" >/dev/null 2>&1; then
  echo "二进制已编译完成：$BINARY_PATH"
  echo "未找到 $PLUGIN_CLI，请安装 codex-proxy-rs 的 cpr-plugin CLI 后执行：" >&2
  echo "  $PLUGIN_CLI package --manifest $ROOT_DIR/plugin.json --binary $BINARY_PATH --target $TARGET --output-dir $ROOT_DIR/dist" >&2
  exit 1
fi

echo "[2/2] 使用 $PLUGIN_CLI 打包插件..."
mkdir -p "$ROOT_DIR/dist"
"$PLUGIN_CLI" package \
  --manifest "$ROOT_DIR/plugin.json" \
  --binary "$BINARY_PATH" \
  --target "$TARGET" \
  --output-dir "$ROOT_DIR/dist"

echo "打包完成，产物位于：$ROOT_DIR/dist"
