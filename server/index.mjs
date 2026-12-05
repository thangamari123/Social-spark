import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.mjs";
import { createCmsHandler } from "./apiHandler.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
loadEnv(projectRoot);
const distDir = path.join(projectRoot, "dist");
const publicDir = path.join(projectRoot, "public");
const port = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
};

const handleCms = createCmsHandler({ projectRoot });

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleCms(req, res);
    if (handled) return;

    const url = new URL(req.url || "/", "http://localhost");
    const relPath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const staticRoot = fs.existsSync(distDir) ? distDir : publicDir;
    const candidate = path.join(staticRoot, relPath);

    if (relPath && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(candidate).pipe(res);
      return;
    }

    const indexHtml = path.join(staticRoot, "index.html");
    if (fs.existsSync(indexHtml)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      fs.createReadStream(indexHtml).pipe(res);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: err.message || "Server error" }));
  }
});

server.listen(port, () => {
  console.log(`[Social Spark CMS] Server running at http://localhost:${port}`);
});
