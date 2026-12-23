const DEFAULT_LIMIT = 5;
const DEFAULT_WINDOW_MS = 60_000;

interface RateEntry {
  timestamps: number[];
}

const store = new Map<string, RateEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * İstek başlıklarından istemci IP adresini çıkarır.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * IP başına kayan pencere (sliding window) hız sınırlaması uygular.
 * Varsayılan: dakikada 5 istek.
 */
export function checkRateLimit(
  ip: string,
  limit = DEFAULT_LIMIT,
  windowMs = DEFAULT_WINDOW_MS,
  now = Date.now()
): RateLimitResult {
  const entry = store.get(ip) ?? { timestamps: [] };
  const cutoff = now - windowMs;
  const recent = entry.timestamps.filter((t) => t > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.set(ip, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  recent.push(now);
  store.set(ip, { timestamps: recent });
  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSec: 0,
  };
}

/** Testler arasında hız sınırlama deposunu sıfırlar. */
export function resetRateLimitForTests(): void {
  store.clear();
}
