#!/usr/bin/env bash
# ==============================================================================
# 本地一键同步文章配图到成都服务器 /data/luokai-blog/uploads/YYYY/MM/
#
# 环境变量（可写入本地 ~/.bashrc 或执行前传入）：
#   BLOG_SSH_TARGET  例如 root@your-server-ip（必填）
#   BLOG_SSH_PORT    SSH 端口，默认 22
#   BLOG_UPLOAD_DIR  远端目录，默认 /data/luokai-blog/uploads
#
# 用法：
#   BLOG_SSH_TARGET="root@1.2.3.4" bash scripts/upload-image.sh ./cover.webp
# ==============================================================================
set -Eeuo pipefail

if [[ $# -lt 1 ]]; then
  echo "用法：BLOG_SSH_TARGET=user@host bash scripts/upload-image.sh <图片路径> [更多图片...]" >&2
  exit 1
fi

: "${BLOG_SSH_TARGET:?请通过环境变量 BLOG_SSH_TARGET 指定 SSH 目标（例如 root@1.2.3.4）}"
BLOG_SSH_PORT="${BLOG_SSH_PORT:-22}"
BLOG_UPLOAD_DIR="${BLOG_UPLOAD_DIR:-/data/luokai-blog/uploads}"

SUBDIR="$(date +%Y/%m)"
REMOTE_DIR="${BLOG_UPLOAD_DIR%/}/${SUBDIR}"

ssh -p "${BLOG_SSH_PORT}" "${BLOG_SSH_TARGET}" "mkdir -p '${REMOTE_DIR}'"

for local_file in "$@"; do
  if [[ ! -f "${local_file}" ]]; then
    echo "跳过不存在的文件：${local_file}" >&2
    continue
  fi

  filename="$(basename "${local_file}")"
  # 规整文件名中的空格与非常规字符，避免 URL 编码问题
  safe_name="$(printf '%s' "${filename}" | tr ' ' '-' | tr -cd 'A-Za-z0-9._-')"
  if [[ -z "${safe_name}" ]]; then
    safe_name="img-$(date +%s).webp"
  fi

  rsync -az --chmod=F644 -e "ssh -p ${BLOG_SSH_PORT}" "${local_file}" "${BLOG_SSH_TARGET}:${REMOTE_DIR}/${safe_name}"
  echo "![${safe_name%.*}](/uploads/${SUBDIR}/${safe_name})"
done
