import http from "node:http";
import { Readable } from "node:stream";
import { spawn } from "node:child_process";
import app from "../dist/server/index.js";

const port = Number(process.env.PORT || 3107);
const modelPath = process.env.AEROVA_MODEL_FILE;
const model =
  modelPath && process.env.AEROVA_AI_PROVIDER === "lmstudio"
    ? spawn(
        "/app/llama-server",
        [
          "-m",
          modelPath,
          "--alias",
          process.env.LM_STUDIO_MODEL || "aerova-local",
          "--host",
          "127.0.0.1",
          "--port",
          "1234",
          "--ctx-size",
          "2048",
          "--parallel",
          "1",
          "--threads",
          "1",
          "--batch-size",
          "128",
          "--ubatch-size",
          "32",
          "--offline",
          "--no-warmup",
          "--no-webui",
        ],
        { cwd: "/app", stdio: ["ignore", "ignore", "pipe"] },
      )
    : null;
// The application still serves sourced guidance and deterministic tools if inference is unavailable.
let startupLog = "";
let captureStartup = Boolean(model);
const startupTimer = setTimeout(() => {
  captureStartup = false;
  startupLog = "";
}, 10_000);
startupTimer.unref();
model?.stderr.on("data", (chunk) => {
  if (captureStartup) startupLog = (startupLog + chunk.toString()).slice(-3000);
});
model?.on("error", (error) => {
  console.error("The local model could not start.", error.code || "unknown");
});
model?.on("exit", (code, signal) => {
  if (code || (signal && signal !== "SIGTERM")) {
    console.error("The local model stopped.", {code, signal});
    if (captureStartup && startupLog.trim()) console.error(startupLog.trim());
  }
});
const server = http.createServer(async (req, res) => {
  try {
    const origin =
      process.env.RENDER_EXTERNAL_URL ||
      "http://" + (req.headers.host || "127.0.0.1:" + port);
    const url = new URL(origin);
    const requested = req.url || "/";
    if (!requested.startsWith("/") || requested.startsWith("//")) {
      res.writeHead(400).end();
      return;
    }
    // Stop collecting subprocess output before the first request that can use it.
    if (captureStartup && requested.startsWith("/api/assistant")) {
      captureStartup = false;
      startupLog = "";
    }
    const method = req.method || "GET";
    const init = {
      method,
      headers: new Headers(
        Object.entries(req.headers).flatMap(([k, v]) =>
          v === undefined ? [] : [[k, Array.isArray(v) ? v.join(", ") : v]],
        ),
      ),
    };
    if (method !== "GET" && method !== "HEAD") {
      init.body = Readable.toWeb(req);
      init.duplex = "half";
    }
    const result = await app.fetch(new Request(url.origin + requested, init));
    res.writeHead(result.status, Object.fromEntries(result.headers));
    if (result.body) {
      const stream = Readable.fromWeb(result.body);
      res.on("close", () => stream.destroy());
      stream.on("error", () => res.destroy()).pipe(res);
    } else res.end();
  } catch {
    if (!res.headersSent)
      res.writeHead(503, {
        "Content-Type": "text/plain",
        "Cache-Control": "no-store",
      });
    res.end("The service is temporarily unavailable.");
  }
});
server.headersTimeout = 15000;
server.requestTimeout = 120000;
server.listen(port, process.env.AEROVA_BIND || "127.0.0.1", () =>
  console.log("Aerova listening on port " + port),
);
for (const name of ["SIGINT", "SIGTERM"])
  process.on(name, () => {
    model?.kill("SIGTERM");
    server.close(() => process.exit(0));
  });
