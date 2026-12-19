import { getCloudflareContext } from "@opennextjs/cloudflare";

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface RateLimitBindings {
  PER_IP_LIMITER?: RateLimiter;
  GLOBAL_LIMITER?: RateLimiter;
}

function getBindings(): RateLimitBindings {
  try {
    return getCloudflareContext().env as unknown as RateLimitBindings;
  } catch {
    // Not running on Cloudflare (next dev or next start), so there is nothing to limit with.
    return {};
  }
}

// Checks the visitor first, so someone already blocked doesn't use up the shared allowance.
export async function isRateLimited(request: Request): Promise<boolean> {
  const { PER_IP_LIMITER, GLOBAL_LIMITER } = getBindings();
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  if (PER_IP_LIMITER && !(await PER_IP_LIMITER.limit({ key: ip })).success) return true;
  if (GLOBAL_LIMITER && !(await GLOBAL_LIMITER.limit({ key: "global" })).success) return true;
  return false;
}
