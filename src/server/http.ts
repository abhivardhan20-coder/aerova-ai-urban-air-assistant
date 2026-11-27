/** Only pass messages written for public display to HttpError. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function jsonResponse(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError)
    return jsonResponse({ error: error.message }, error.status);
  return jsonResponse(
    { error: "The service is temporarily unavailable. Please try again." },
    503,
  );
}

/** Capacity-bounded least recently used entries. */
export class BoundedCache<T> {
  private readonly entries = new Map<string, T>();
  private readonly capacity: number;

  constructor(capacity: number) {
    if (!Number.isSafeInteger(capacity) || capacity < 1)
      throw new Error("Invalid cache capacity");
    this.capacity = capacity;
  }

  get(key: string): T | undefined {
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  set(key: string, value: T): void {
    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next();
      if (!oldest.done) this.entries.delete(oldest.value);
    }
  }
}

export async function readLimitedJson(
  message: Request | Response,
  maxBytes: number,
): Promise<unknown> {
  const declared = message.headers.get("content-length");
  if (declared !== null) {
    const bytes = /^\d+$/.test(declared) ? Number(declared) : NaN;
    if (Number.isNaN(bytes) || bytes > maxBytes) {
      void message.body?.cancel().catch(() => undefined);
      if (bytes > maxBytes)
        throw new HttpError(413, "The request is too large.");
      throw new HttpError(400, "Invalid content length.");
    }
  }
  if (!message.body) throw new HttpError(400, "A JSON body is required.");
  const reader = message.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes)
        throw new HttpError(413, "The request is too large.");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "The body must contain valid UTF-8 JSON.");
  } finally {
    reader.releaseLock();
  }
}

export async function readJsonBody(
  request: Request,
  maxBytes = 16_384,
): Promise<unknown> {
  const media = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (media !== "application/json")
    throw new HttpError(415, "Send the request as application/json.");
  return readLimitedJson(request, maxBytes);
}

const limits = new BoundedCache<{ hits: number; resetAt: number }>(2048);

function clientBucket(request: Request): string {
  // Both headers are trusted only inside their corresponding hosting platform.
  let address: string | null = null;
  if (typeof process !== "undefined" && process.env.VERCEL === "1") {
    address = request.headers.get("x-vercel-forwarded-for");
  } else if (
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  ) {
    address = request.headers.get("cf-connecting-ip");
  }
  return address && /^[\da-f.:]{2,45}$/i.test(address) ? address : "shared";
}

/** Local to one process or isolate. Cross-instance quotas require deployment-level rate limiting. */
export function rateLimit(
  request: Request,
  scope: string,
  max: number,
  windowMs: number,
): Response | null {
  const now = Date.now();
  const key = scope + "|" + clientBucket(request);
  let bucket = limits.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { hits: 0, resetAt: now + windowMs };
    limits.set(key, bucket);
  }
  if (bucket.hits >= max) {
    return jsonResponse(
      { error: "Too many requests. Please try again shortly." },
      429,
      {
        "Retry-After": String(
          Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        ),
      },
    );
  }
  bucket.hits++;
  return null;
}
