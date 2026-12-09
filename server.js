/*
 * Ritm — small production server for Render.com (Web Service).
 * No dependencies: only Node.js built-in modules.
 *
 *   node server.js          → http://localhost:3000
 *   GET /healthz            → "ok"  (for Render health checks and UptimeRobot)
 *
 * Only the site's own files are served (index.html, css/, js/, favicon, robots, 404),
 * so nothing else from the repository (server.js, package.json, .git …) is ever exposed.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;

const PUBLIC_FILES = new Set(["index.html", "404.html", "favicon.svg", "robots.txt"]);
const PUBLIC_DIRS = ["css", "js"];

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN"
};

function isPublic(rel) {
  if (rel.includes("..")) return false;
  if (PUBLIC_FILES.has(rel)) return true;
  return PUBLIC_DIRS.some(dir => rel.startsWith(dir + "/"));
}

function send(res, status, headers, body, isHead) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(isHead ? undefined : body);
}

function sendFile(res, rel, status, isHead) {
  const file = path.join(ROOT, rel);
  fs.readFile(file, (err, data) => {
    if (err) {
      if (rel === "404.html") return send(res, 404, { "Content-Type": TYPES[".txt"] }, "Not found", isHead);
      return sendFile(res, "404.html", 404, isHead);
    }
    const ext = path.extname(rel).toLowerCase();
    // HTML is always re-checked so visitors get updates at once;
    // CSS/JS links carry ?v=… so they can be cached for an hour.
    const cache = ext === ".html" ? "no-cache" : "public, max-age=3600";
    send(res, status, {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": cache
    }, data, isHead);
  });
}

const server = http.createServer((req, res) => {
  const isHead = req.method === "HEAD";
  if (req.method !== "GET" && !isHead) {
    return send(res, 405, { "Allow": "GET, HEAD", "Content-Type": TYPES[".txt"] }, "Method not allowed", isHead);
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return send(res, 400, { "Content-Type": TYPES[".txt"] }, "Bad request", isHead);
  }

  if (pathname === "/healthz") {
    return send(res, 200, { "Content-Type": TYPES[".txt"], "Cache-Control": "no-store" }, "ok", isHead);
  }

  let rel = path.posix.normalize(pathname).replace(/^\/+/, "");
  if (rel === "" || rel.endsWith("/")) rel += "index.html";

  if (!isPublic(rel)) return sendFile(res, "404.html", 404, isHead);
  sendFile(res, rel, 200, isHead);
});

server.listen(PORT, () => {
  console.log(`Ritm is running on http://localhost:${PORT}`);
});
