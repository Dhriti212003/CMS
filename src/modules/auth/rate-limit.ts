import { RATE_LIMIT_CONFIG } from "@/config/constants";
import { connectDB } from "@/lib/db";
import { RateLimitRecordModel } from "./rate-limit-model";

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function buildLoginRateLimitKey(email: string, ipAddress?: string | null): string {
  const normalizedEmail = email.toLowerCase().trim() || "unknown";
  const ip = (ipAddress || "local").trim();
  return `login:${normalizedEmail}:${ip}`;
}

export async function checkLoginRateLimit(
  key: string
): Promise<RateLimitCheckResult> {
  await connectDB();
  const now = new Date();
  const record = await RateLimitRecordModel.findOne({ key }).lean();

  if (!record || record.expiresAt <= now) {
    return {
      allowed: true,
      remaining: RATE_LIMIT_CONFIG.LOGIN_MAX_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  const remaining = Math.max(
    0,
    RATE_LIMIT_CONFIG.LOGIN_MAX_ATTEMPTS - record.attempts
  );
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((record.expiresAt.getTime() - now.getTime()) / 1000)
  );

  return {
    allowed: record.attempts < RATE_LIMIT_CONFIG.LOGIN_MAX_ATTEMPTS,
    remaining,
    retryAfterSeconds,
  };
}

export async function recordFailedLogin(key: string): Promise<void> {
  await connectDB();
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + RATE_LIMIT_CONFIG.LOGIN_WINDOW_MS);

  const existing = await RateLimitRecordModel.findOne({ key });
  if (!existing || existing.expiresAt <= now) {
    await RateLimitRecordModel.findOneAndUpdate(
      { key },
      { $set: { attempts: 1, expiresAt: nextExpiry } },
      { upsert: true }
    );
    return;
  }

  await RateLimitRecordModel.updateOne(
    { _id: existing._id },
    { $inc: { attempts: 1 } }
  );
}

export async function clearLoginRateLimit(key: string): Promise<void> {
  await connectDB();
  await RateLimitRecordModel.deleteOne({ key });
}
