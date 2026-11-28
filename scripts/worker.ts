import assetsJson from "aerova:assets";
import headersJson from "aerova:headers";
import { GET as air } from "@/app/api/air-quality/route";
import { GET as cities } from "@/app/api/geocode/route";
import { POST as assistant } from "@/app/api/assistant/route";

const assets = assetsJson as Record<string, [string, string]>;
const security = headersJson as Record<string, string>;
const routes: Record<string, [string, (req: Request) => Promise<Response>]> = {
  "/api/air-quality": ["GET", air],
  "/api/geocode": ["GET", cities],
  "/api/assistant": ["POST", assistant],
};
const cachedHeaders = (source: Headers) => {
  const h = new Headers(source);
  for (const [k, v] of Object.entries(security)) h.set(k, v);
  return h;
};
function acceptsGzip(request: Request) {
  return (
    request.headers
      .get("Accept-Encoding")
      ?.split(",")
      .some((entry) => {
        const [coding, quality] = entry.trim().toLowerCase().split(";", 2);
        return (
          coding.trim() === "gzip" &&
          (!quality || Number(quality.trim().slice(2)) > 0)
        );
      }) ?? false
  );
}
export default {
  async fetch(request: Request, env?: Record<string, string>) {
    const url = new URL(request.url);
    // Copy only the deployment bindings used by the shared server handlers.
    const runtime = globalThis as unknown as {
      process?: { env: Record<string, string | undefined> };
    };
    if (!runtime.process) runtime.process = { env: {} };
    if (env) {
      for (const key of [
        "GEMINI_API_KEY",
        "GEMINI_MODEL",
        "OPEN_METEO_API_KEY",
        "AEROVA_FORECAST_ORIGIN",
        "AEROVA_AI_PROVIDER",
      ]) {
        const value = env[key];
        // Node-compatible process.env turns an assigned undefined into a string.
        if (typeof value === "string") runtime.process.env[key] = value;
        else delete runtime.process.env[key];
      }
    }
    const identifier = url.pathname.replace(/\/$/, "") || "/";
    const endpoint = Object.hasOwn(routes, identifier)
      ? routes[identifier]
      : undefined;
    if (endpoint) {
      if (request.method !== endpoint[0])
        return new Response(null, {
          status: 405,
          headers: { Allow: endpoint[0], ...security },
        });
      const r = await endpoint[1](request);
      return new Response(r.body, {
        status: r.status,
        headers: cachedHeaders(r.headers),
      });
    }
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD", ...security },
      });
    const found = Object.hasOwn(assets, identifier),
      item = assets[found ? identifier : "/404"];
    const headers = new Headers({
      ...security,
      "Content-Type": item[0],
      "Cache-Control":
        found && identifier.startsWith("/_next/static/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      Vary: "Accept-Encoding",
    });
    if (env && item[0].startsWith("text/html")) {
      // Cloudflare uses the per-response nonce for its own challenge script.
      const nonce = crypto.randomUUID().replaceAll("-", "");
      headers.set(
        "Content-Security-Policy",
        security["Content-Security-Policy"].replace(
          "script-src 'self'",
          `script-src 'self' 'nonce-${nonce}'`,
        ),
      );
    }
    const gzip = acceptsGzip(request);
    if (gzip) headers.set("Content-Encoding", "gzip");
    if (request.method === "HEAD")
      return new Response(null, { status: found ? 200 : 404, headers });
    const bytes = Uint8Array.from(atob(item[1]), (c) => c.charCodeAt(0));
    const body = gzip
      ? bytes
      : new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const options = {
      status: found ? 200 : 404,
      headers,
      encodeBody: "manual",
    };
    return new Response(body, options);
  },
};
