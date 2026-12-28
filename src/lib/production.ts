// Production-ready engineering utilities (Study Video: 16 Production Prompts)

type RateEntry = { count: number; resetAt: number };
const rateMap = new Map<string, RateEntry>();

/** Sliding-window rate limiter to protect mutations & logins from bots. */
export function checkRateLimit(key: string, limit = 30, windowMs = 60_000): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const current = rateMap.get(key);
  if (!current || now > current.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, retryAfterSec: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/** Generate client IP key safely from request headers. */
export function getClientKey(req: Request, scope: string): string {
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0].trim() : "local";
  return `${scope}:${ip}`;
}

/** Fetch with AbortController timeout + exponential backoff retries. */
export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  { retries = 2, timeoutMs = 8000, backoffMs = 400 } = {}
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, attempt)));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Network request timed out");
}

/** Safe pagination parser */
export function parsePagination(searchParams: URLSearchParams, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(searchParams.get("limit") || defaultLimit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

/** Generate deterministic-safe idempotency key for charge/stamp once */
export function createIdempotencyKey(prefix = "IDM"): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8).toUpperCase()
    : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}
