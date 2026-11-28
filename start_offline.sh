#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

MODE="${1:-start}"
if [[ "$MODE" != "start" && "$MODE" != "test" && "$MODE" != "check" ]]; then
  echo "[错误] 未知模式: $MODE，仅支持 start | test | check"
  exit 1
fi

echo "============================================================"
echo "开卷考试公式辅助工具 · 启动前环境自检"
echo "============================================================"

# 1. 核心文件自检
for rel in "app/src/server.ts" "content/seeds/laser_course_pack.v1.json" "app/public/vendor/katex/katex.min.js" "app/public/vendor/katex/katex.min.css" "scripts/launcher.mjs"; do
  if [[ ! -f "$rel" ]]; then
    echo "[错误] 缺少核心文件: $rel"
    echo "请先将 ZIP 压缩包完整解压后再运行。"
    exit 1
  fi
done
echo "[自检 1/3] 核心代码、111 条公式库与本地 KaTeX 资源完整。"

test_node_runtime() {
  local node_bin="$1"
  [[ -n "$node_bin" && -x "$node_bin" && -f "scripts/launcher.mjs" ]] || return 1
  "$node_bin" --no-warnings scripts/launcher.mjs probe >/dev/null 2>&1
}

install_portable_node() {
  local os_raw arch_raw os_tag arch_tag fallback_ver="v24.22.3"
  os_raw="$(uname -s)"
  arch_raw="$(uname -m)"

  case "$os_raw" in
    Darwin) os_tag="darwin" ;;
    Linux)  os_tag="linux" ;;
    *)
      echo "[错误] 暂不支持自动下载当前系统 ($os_raw) 的便携 Node.js，请手动安装 Node.js >= 22.18.0: https://nodejs.org/"
      return 1
      ;;
  esac

  case "$arch_raw" in
    arm64|aarch64) arch_tag="arm64" ;;
    x86_64|amd64)  arch_tag="x64" ;;
    *)
      echo "[错误] 暂不支持当前 CPU 架构 ($arch_raw) 的自动下载，请手动安装 Node.js >= 22.18.0: https://nodejs.org/"
      return 1
      ;;
  esac

  local tmp_dir=".runtime/tmp"
  local tgz_path="$tmp_dir/node.tar.gz"
  local extract_dir="$tmp_dir/extracted"
  mkdir -p "$tmp_dir" "$extract_dir"

  local mirrors=(
    "https://npmmirror.com/mirrors/node"
    "https://mirrors.tuna.tsinghua.edu.cn/nodejs-release"
    "https://nodejs.org/dist"
  )

  echo "[自动补齐] 正在下载便携版 Node.js $fallback_ver ($os_tag-$arch_tag) 到 ./.runtime/node ..."
  for mirror in "${mirrors[@]}"; do
    local url="$mirror/$fallback_ver/node-$fallback_ver-$os_tag-$arch_tag.tar.gz"
    echo "-> 尝试镜像: $url"
    rm -f "$tgz_path"
    rm -rf "$extract_dir"
    mkdir -p "$extract_dir"

    local ok=0
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL --connect-timeout 10 --max-time 180 "$url" -o "$tgz_path" && ok=1 || ok=0
    elif command -v wget >/dev/null 2>&1; then
      wget -q --timeout=20 -O "$tgz_path" "$url" && ok=1 || ok=0
    else
      echo "[错误] 未找到 curl 或 wget，无法自动下载。请手动安装 Node.js >= 22.18.0: https://nodejs.org/"
      rm -rf "$tmp_dir"
      return 1
    fi

    if [[ "$ok" -eq 1 && -s "$tgz_path" ]]; then
      tar -xzf "$tgz_path" -C "$extract_dir"
      local inner_dir="$extract_dir/node-$fallback_ver-$os_tag-$arch_tag"
      if [[ -x "$inner_dir/bin/node" ]]; then
        rm -rf ".runtime/node"
        mkdir -p ".runtime"
        mv "$inner_dir" ".runtime/node"
        rm -rf "$tmp_dir"
        if test_node_runtime "./.runtime/node/bin/node"; then
          echo "[自动补齐] 便携 Node.js 安装并验证通过！"
          return 0
        fi
      fi
    fi
    echo "   当前镜像下载失败，切换下一个..."
  done

  rm -rf "$tmp_dir"
  echo "[错误] 自动下载失败，请手动安装 Node.js >= 22.18.0（推荐 24 LTS）: https://nodejs.org/"
  return 1
}

# 2. Node.js 运行环境自检与自动补齐
RESOLVED_NODE=""
if test_node_runtime "./.runtime/node/bin/node"; then
  RESOLVED_NODE="./.runtime/node/bin/node"
  echo "[自检 2/3] 命中内置便携 Node.js ($("$RESOLVED_NODE" -v))"
elif command -v node >/dev/null 2>&1 && test_node_runtime "$(command -v node)"; then
  RESOLVED_NODE="$(command -v node)"
  echo "[自检 2/3] 命中系统 Node.js ($("$RESOLVED_NODE" -v))"
else
  echo "[自检 2/3] 未检测到 Node.js >= 22.18.0，准备自动下载便携版..."
  install_portable_node
  RESOLVED_NODE="./.runtime/node/bin/node"
fi

# 3. 本地数据库与可选 Ollama 检查
if [[ -f "runtime_data/formulas.sqlite" ]]; then
  echo "[自检 3/3] 已检测到本地 SQLite 数据库 (runtime_data/formulas.sqlite)。"
else
  echo "[自检 3/3] 首次启动将自动从 111 条课程种子包初始化本地数据库。"
fi

if command -v curl >/dev/null 2>&1 && curl -fsS --max-time 1 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
  echo "         [可选] 检测到本地 Ollama 服务运行中。"
else
  echo "         [可选] 未检测到 Ollama，简答题将自动使用内置极速离线模板，不影响正常使用。"
fi

if [[ "$MODE" == "check" ]]; then
  echo "============================================================"
  echo "[环境自检完成] 当前计算机已具备完整运行条件！"
  echo "============================================================"
  exit 0
fi

exec "$RESOLVED_NODE" scripts/launcher.mjs "$MODE"
