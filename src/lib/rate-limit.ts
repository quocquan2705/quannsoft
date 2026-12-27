// shortcut: in-memory rate-limit theo IP; nang cap len Upstash Redis neu luu luong cao
const buckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  scope: string,
  req: Request,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const key = `${scope}:${getClientIp(req)}`;
  const now = Date.now();
  const cur = buckets.get(key);

  if (!cur || cur.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (cur.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }

  cur.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
