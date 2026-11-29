import assets from "aerova:assets";
import security from "aerova:headers";
import { handleAirQuality } from "@/server/air-quality";
import { handleAssistant } from "@/server/assistant";
import { handleGeocode } from "@/server/geocode";
import { jsonResponse } from "@/server/http";
import { readRuntimeConfig, type RuntimeConfig } from "@/server/runtime-config";

type Handler = (request: Request, config: RuntimeConfig) => Promise<Response>;
const routes: Record<string, ["GET" | "POST", Handler]> = {
  "/api/air-quality": ["GET", handleAirQuality],
  "/api/geocode": ["GET", handleGeocode],
  "/api/assistant": ["POST", handleAssistant],
};
const withSecurityHeaders = (source: Headers) => {
  const headers = new Headers(source);
  for (const [key, value] of Object.entries(security)) headers.set(key, value);
  return headers;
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
const worker = {
  async fetch(request: Request, env?: Readonly<Record<string, unknown>>) {
    const url = new URL(request.url);
    const identifier = url.pathname.replace(/\/$/, "") || "/";
    const endpoint = Object.hasOwn(routes, identifier)
      ? routes[identifier]
      : undefined;
    if (endpoint) {
      const [method, handler] = endpoint;
      const head = request.method === "HEAD";
      const response =
        request.method === method || (head && method === "GET")
          ? await handler(request, readRuntimeConfig(env))
          : jsonResponse(
              { error: "Use one of the allowed request methods." },
              405,
              { Allow: method === "GET" ? "GET, HEAD" : "POST" },
            );
      if (head) void response.body?.cancel().catch(() => undefined);
      return new Response(head ? null : response.body, {
        status: response.status,
        headers: withSecurityHeaders(response.headers),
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

export default worker;
