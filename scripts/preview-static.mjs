import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const publicDir = path.join(rootDir, '.output', 'public')
const port = Number.parseInt(process.env.PORT || '3000', 10)
const host = process.env.HOST || '127.0.0.1'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
}

if (!fs.existsSync(publicDir)) {
  console.error('未找到静态构建产物 .output/public，请先执行 pnpm generate')
  process.exit(1)
}

function resolveStaticFile(rawPathname) {
  let pathname
  try {
    pathname = decodeURIComponent(rawPathname)
  } catch {
    return null
  }

  const normalized = path.posix.normalize(pathname)
  const relative = normalized.replace(/^\/+/, '')
  const candidates = [
    path.resolve(publicDir, relative),
    path.resolve(publicDir, relative, 'index.html')
  ]

  for (const candidate of candidates) {
    const rel = path.relative(publicDir, candidate)
    if (rel.startsWith('..') || path.isAbsolute(rel)) continue
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate
    }
  }
  return null
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${host}:${port}`)
  const filePath = resolveStaticFile(url.pathname)

  if (filePath) {
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
    fs.createReadStream(filePath).pipe(res)
    return
  }

  const notFoundPage = path.join(publicDir, '404.html')
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
  if (fs.existsSync(notFoundPage)) {
    fs.createReadStream(notFoundPage).pipe(res)
  } else {
    res.end('404 Not Found')
  }
})

server.listen(port, host, () => {
  console.log(`[preview] 静态站点已启动：http://${host}:${port}`)
  console.log(`[preview] 静态根目录：${publicDir}`)
})
