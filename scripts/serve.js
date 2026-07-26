import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { hostname } from "node:os";
import { extname, resolve, sep } from "node:path";

const PORT = Number(process.env.PORT) || 4173;
const HOST = "0.0.0.0";
const ROOT = resolve(process.cwd());
const MIME_TYPES = Object.freeze({
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8"
});

function localHostname() {
  const name = hostname().replace(/\.local$/i, "");
  return `${name}.local`;
}

function sendText(response, statusCode, message) {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(message);
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD");
      sendText(response, 405, "Method not allowed");
      return;
    }

    const url = new URL(request.url ?? "/", "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    let filePath = resolve(ROOT, `.${pathname}`);

    if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${sep}`)) {
      sendText(response, 403, "Forbidden");
      return;
    }

    let fileStats = await stat(filePath);
    if (fileStats.isDirectory()) {
      filePath = resolve(filePath, "index.html");
      fileStats = await stat(filePath);
    }
    if (!fileStats.isFile()) throw new Error("Not a file");

    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      "Content-Length": fileStats.size,
      "Cache-Control": "no-cache"
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    createReadStream(filePath).pipe(response);
  } catch {
    sendText(response, 404, "Not found");
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the previous server and try again.`);
    process.exitCode = 1;
    return;
  }
  throw error;
});

server.listen(PORT, HOST, () => {
  console.log("Fretboard Chord Visualizer is running:");
  console.log(`  This Mac: http://localhost:${PORT}`);
  console.log(`  iPhone:   http://${localHostname()}:${PORT}`);
  console.log("\nKeep this terminal open and keep both devices on the same Wi-Fi.");
});
