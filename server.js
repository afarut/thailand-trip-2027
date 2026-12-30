import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";

const ROUTES = {
  "/": { file: "index.html", type: "text/html; charset=utf-8", cache: "public, max-age=300" },
  "/index.html": { file: "index.html", type: "text/html; charset=utf-8", cache: "public, max-age=300" },
  "/styles.css": { file: "styles.css", type: "text/css; charset=utf-8", cache: "public, max-age=3600" },
  "/app.js": { file: "app.js", type: "application/javascript; charset=utf-8", cache: "public, max-age=3600" },
  "/data/tour-data.js": { file: "data/tour-data.js", type: "application/javascript; charset=utf-8", cache: "public, max-age=3600" }
};

// Preload, precompress (gzip level 9), and compute ETag once at startup
const ASSETS = new Map();
for (const [route, meta] of Object.entries(ROUTES)) {
  const raw = fs.readFileSync(path.join(__dirname, meta.file));
  const gz = zlib.gzipSync(raw, { level: 9 });
  const etag = `"${crypto.createHash("sha256").update(raw).digest("hex").slice(0, 16)}"`;
  ASSETS.set(route, {
    type: meta.type,
    cache: meta.cache,
    etag,
    raw,
    gz
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const pathname = new URL(req.url || "/", "http://localhost").pathname;

  if (pathname === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("ok");
    return;
  }

  const asset = ASSETS.get(pathname);
  if (!asset) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  if (req.headers["if-none-match"] === asset.etag) {
    res.writeHead(304, {
      "ETag": asset.etag,
      "Cache-Control": asset.cache,
      "Vary": "Accept-Encoding"
    });
    res.end();
    return;
  }

  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  const useGzip = acceptEncoding.includes("gzip");
  const body = useGzip ? asset.gz : asset.raw;

  const headers = {
    "Content-Type": asset.type,
    "Content-Length": body.length,
    "Cache-Control": asset.cache,
    "ETag": asset.etag,
    "Vary": "Accept-Encoding",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  };

  if (useGzip) {
    headers["Content-Encoding"] = "gzip";
  }

  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
  } else {
    res.end(body);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Thailand Trip 2027 v3 running at http://localhost:${PORT}`);
});
