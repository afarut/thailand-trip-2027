import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";

const ROUTES = {
  "/": { file: "index.html", type: "text/html; charset=utf-8" },
  "/index.html": { file: "index.html", type: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", type: "text/css; charset=utf-8" },
  "/app.js": { file: "app.js", type: "application/javascript; charset=utf-8" },
  "/data/places.js": { file: "data/places.js", type: "application/javascript; charset=utf-8" }
};

// Preload and precompress tiny static assets once at startup for minimal CPU & egress
const ASSETS = new Map();
for (const [route, meta] of Object.entries(ROUTES)) {
  const fullPath = path.join(__dirname, meta.file);
  const raw = fs.readFileSync(fullPath);
  const gz = zlib.gzipSync(raw, { level: 9 });
  ASSETS.set(route, {
    type: meta.type,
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

  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  const useGzip = acceptEncoding.includes("gzip");
  const body = useGzip ? asset.gz : asset.raw;

  const headers = {
    "Content-Type": asset.type,
    "Content-Length": body.length,
    "Cache-Control": "public, max-age=300",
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
  console.log(`Thailand Trip Map running at http://localhost:${PORT}`);
});
