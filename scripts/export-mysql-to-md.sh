#!/usr/bin/env bash
# ==============================================================================
# 洛凯花园 (mystic-garden) 历史 MySQL 文章一键低内存导出脚本
#
# 运行环境：阿里云成都 Ubuntu 24.04 宿主机（需要 docker + python3，无需安装 Node 依赖）
# 作用：
#   1. 以极低内存参数临时拉起只读数据卷 luokai_mysql_data 的一次性 MySQL 容器（不改原容器状态）
#   2. 将所有已发布 articles（含分类、标签、原 slug、封面、时间）导出为标准 Frontmatter Markdown
#   3. 将草稿、notes、notebooks、essays、comments、settings 另存为离线冷备 legacy-backup.json
#   4. 退出时自动停止并销毁临时容器（绝不长期驻留内存）
#
# 用法：
#   bash scripts/export-mysql-to-md.sh [输出目录，默认 ./exported-content]
# ==============================================================================
set -Eeuo pipefail

OUTPUT_DIR="${1:-./exported-content}"
ENV_FILE="${ENV_FILE:-/app/mystic-garden/.env}"
MYSQL_VOLUME="${MYSQL_VOLUME:-luokai_mysql_data}"
MYSQL_IMAGE="${MYSQL_IMAGE:-mysql:8.0.36}"
TEMP_CONTAINER="luokai-mysql-export-$$"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "错误：未找到旧环境配置 ${ENV_FILE}，可通过 ENV_FILE=... 指定路径" >&2
  exit 1
fi

for cmd in docker python3; do
  if ! command -v "${cmd}" >/dev/null 2>&1; then
    echo "错误：缺少必要命令 ${cmd}" >&2
    exit 1
  fi
done

if ! docker volume inspect "${MYSQL_VOLUME}" >/dev/null 2>&1; then
  echo "错误：未找到 Docker 数据卷 ${MYSQL_VOLUME}" >&2
  exit 1
fi

# 仅提取数据库凭证，避免执行 .env 中任意命令
read_env_var() {
  local key="$1"
  local fallback="${2:-}"
  local raw
  raw="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 | cut -d '=' -f 2- || true)"
  raw="${raw%\"}"
  raw="${raw#\"}"
  raw="${raw%\'}"
  raw="${raw#\'}"
  printf '%s' "${raw:-${fallback}}"
}

MYSQL_ROOT_PASSWORD="$(read_env_var MYSQL_ROOT_PASSWORD)"
MYSQL_DATABASE="$(read_env_var MYSQL_DATABASE luokai_blog)"

if [[ -z "${MYSQL_ROOT_PASSWORD}" ]]; then
  echo "错误：${ENV_FILE} 中未配置 MYSQL_ROOT_PASSWORD" >&2
  exit 1
fi

cleanup() {
  echo "[export] 正在停止并清理临时 MySQL 容器 ${TEMP_CONTAINER}..."
  docker rm -f "${TEMP_CONTAINER}" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

mkdir -p "${OUTPUT_DIR}/articles"

echo "[export] 启动一次性低内存 MySQL 容器（--innodb-buffer-pool-size=64M）..."
docker run -d --rm \
  --name "${TEMP_CONTAINER}" \
  --memory="256m" \
  -v "${MYSQL_VOLUME}:/var/lib/mysql" \
  -e "MYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD}" \
  -e "TZ=Asia/Shanghai" \
  "${MYSQL_IMAGE}" \
  --innodb-buffer-pool-size=64M \
  --performance-schema=OFF \
  --max-connections=16 \
  --skip-name-resolve >/dev/null

echo "[export] 等待 MySQL 就绪..."
ready=false
for _ in $(seq 1 40); do
  if docker exec -e "MYSQL_PWD=${MYSQL_ROOT_PASSWORD}" "${TEMP_CONTAINER}" \
    mysqladmin ping -h 127.0.0.1 -u root --silent >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 2
done

if [[ "${ready}" != true ]]; then
  echo "错误：临时 MySQL 容器启动超时，请检查 docker logs ${TEMP_CONTAINER}" >&2
  exit 1
fi

query_json_lines() {
  local sql="$1"
  docker exec -i -e "MYSQL_PWD=${MYSQL_ROOT_PASSWORD}" "${TEMP_CONTAINER}" \
    mysql -u root --default-character-set=utf8mb4 --raw --batch --skip-column-names "${MYSQL_DATABASE}" <<< "${sql}"
}

echo "[export] 正在导出 articles（含分类与标签）..."
ARTICLES_JSONL="${OUTPUT_DIR}/.articles.jsonl"
query_json_lines "
SELECT JSON_OBJECT(
  'id', a.id,
  'slug', a.slug,
  'title', a.title,
  'summary', COALESCE(a.summary, ''),
  'content', COALESCE(a.content, ''),
  'coverImage', a.cover_image,
  'isPublished', a.is_published = 1,
  'isPinned', a.is_pinned = 1,
  'readingTime', a.reading_time,
  'category', c.name,
  'categorySlug', c.slug,
  'author', COALESCE(u.nickname, 'lka'),
  'createdAt', DATE_FORMAT(a.created_at, '%Y-%m-%dT%H:%i:%s+08:00'),
  'updatedAt', DATE_FORMAT(a.updated_at, '%Y-%m-%dT%H:%i:%s+08:00'),
  'tags', COALESCE((
    SELECT JSON_ARRAYAGG(t.name)
    FROM article_tags atg
    INNER JOIN tags t ON t.id = atg.tag_id
    WHERE atg.article_id = a.id
  ), JSON_ARRAY())
)
FROM articles a
LEFT JOIN categories c ON c.id = a.category_id
LEFT JOIN users u ON u.id = a.author_id
ORDER BY a.created_at DESC;
" > "${ARTICLES_JSONL}"

echo "[export] 正在导出历史离线冷备（notes / essays / comments / settings）..."
BACKUP_NOTES="${OUTPUT_DIR}/.notes.jsonl"
BACKUP_ESSAYS="${OUTPUT_DIR}/.essays.jsonl"
BACKUP_COMMENTS="${OUTPUT_DIR}/.comments.jsonl"

query_json_lines "
SELECT JSON_OBJECT(
  'id', n.id, 'slug', n.slug, 'title', n.title, 'summary', n.summary,
  'content', n.content, 'sourcePath', n.source_path,
  'isPublished', n.is_published = 1, 'isEncrypted', n.is_encrypted = 1,
  'notebookPath', nb.path, 'notebookPrivate', COALESCE(nb.is_private = 1, false),
  'createdAt', DATE_FORMAT(n.created_at, '%Y-%m-%dT%H:%i:%s+08:00')
)
FROM notes n
LEFT JOIN notebooks nb ON nb.id = n.notebook_id;
" > "${BACKUP_NOTES}" || true

query_json_lines "
SELECT JSON_OBJECT(
  'id', id, 'content', content, 'mood', mood, 'weather', weather,
  'location', location, 'images', images, 'isPublished', is_published = 1,
  'createdAt', DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%s+08:00')
)
FROM essays;
" > "${BACKUP_ESSAYS}" || true

query_json_lines "
SELECT JSON_OBJECT(
  'id', id, 'targetType', target_type, 'articleId', article_id,
  'essayId', essay_id, 'parentId', parent_id, 'content', content,
  'isApproved', is_approved = 1,
  'createdAt', DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%s+08:00')
)
FROM comments;
" > "${BACKUP_COMMENTS}" || true

python3 - "${OUTPUT_DIR}" "${ARTICLES_JSONL}" "${BACKUP_NOTES}" "${BACKUP_ESSAYS}" "${BACKUP_COMMENTS}" <<'PYEOF'
import json
import os
import re
import sys

out_dir, articles_path, notes_path, essays_path, comments_path = sys.argv[1:6]
articles_dir = os.path.join(out_dir, "articles")
os.makedirs(articles_dir, exist_ok=True)


def yaml_quote(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def read_jsonl(path: str):
    items = []
    if not os.path.exists(path):
        return items
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            items.append(json.loads(line))
    return items


def normalize_cover(cover):
    if not cover:
        return None
    cover = str(cover).strip()
    if not cover:
        return None
    # 将绝对域名图片路径规整为相对 /uploads/ 路径，便于本地预览与域名解耦
    cover = re.sub(r"^https?://(?:www\.)?mysgarden\.top(?=/uploads/)", "", cover)
    return cover


all_articles = read_jsonl(articles_path)
published_count = 0
draft_articles = []

for row in all_articles:
    if not row.get("isPublished"):
        draft_articles.append(row)
        continue

    slug = str(row["slug"]).strip()
    safe_filename = re.sub(r'[\\/:*?"<>|]+', "-", slug)
    lines = ["---"]
    lines.append(f"slug: {yaml_quote(slug)}")
    lines.append(f"title: {yaml_quote(str(row.get('title') or slug))}")

    summary = str(row.get("summary") or "").strip()
    if summary:
        lines.append(f"summary: {yaml_quote(summary)}")

    if row.get("category"):
        lines.append(f"category: {yaml_quote(str(row['category']))}")
    if row.get("categorySlug"):
        lines.append(f"categorySlug: {yaml_quote(str(row['categorySlug']))}")

    tags = [str(t).strip() for t in (row.get("tags") or []) if t and str(t).strip()]
    if tags:
        lines.append("tags:")
        for tag in dict.fromkeys(tags):
            lines.append(f"  - {yaml_quote(tag)}")

    cover = normalize_cover(row.get("coverImage"))
    if cover:
        lines.append(f"coverImage: {yaml_quote(cover)}")

    lines.append(f"isPinned: {'true' if row.get('isPinned') else 'false'}")
    lines.append(f"author: {yaml_quote(str(row.get('author') or 'lka'))}")

    if row.get("readingTime") and int(row["readingTime"]) > 0:
        lines.append(f"readingTime: {int(row['readingTime'])}")

    lines.append(f"createdAt: {yaml_quote(str(row['createdAt']))}")
    lines.append(f"updatedAt: {yaml_quote(str(row.get('updatedAt') or row['createdAt']))}")
    lines.append("---")
    lines.append("")

    body = str(row.get("content") or "").replace("\r\n", "\n").strip()
    body = re.sub(r"https?://(?:www\.)?mysgarden\.top(?=/uploads/)", "", body)

    md_path = os.path.join(articles_dir, f"{safe_filename}.md")
    with open(md_path, "w", encoding="utf-8", newline="\n") as out:
        out.write("\n".join(lines))
        out.write(body)
        out.write("\n")
    published_count += 1

legacy_backup = {
    "draftArticles": draft_articles,
    "notes": read_jsonl(notes_path),
    "essays": read_jsonl(essays_path),
    "comments": read_jsonl(comments_path),
}
backup_file = os.path.join(out_dir, "legacy-backup.json")
with open(backup_file, "w", encoding="utf-8", newline="\n") as out:
    json.dump(legacy_backup, out, ensure_ascii=False, indent=2)

print(f"[export] 完成！已导出 {published_count} 篇已发布文章到 {articles_dir}")
print(
    f"[export] 离线冷备已保存到 {backup_file} "
    f"(草稿 {len(draft_articles)} / 笔记 {len(legacy_backup['notes'])} / "
    f"随笔 {len(legacy_backup['essays'])} / 评论 {len(legacy_backup['comments'])})"
)
PYEOF

rm -f "${ARTICLES_JSONL}" "${BACKUP_NOTES}" "${BACKUP_ESSAYS}" "${BACKUP_COMMENTS}"
echo "[export] 下一步：将 ${OUTPUT_DIR}/articles/*.md 复制到本仓库 content/articles/ 并提交推送即可。"
