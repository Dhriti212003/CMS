export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "Missing required environment variable: MONGODB_URI. Configure it in .env (see .env.example)."
    );
  }
  return uri;
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "Missing required environment variable: AUTH_SECRET. Generate one with `openssl rand -base64 32` and add it to .env."
    );
  }
  return secret;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function getGaMeasurementId(): string | null {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return id || null;
}

export function validateServerEnv(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!process.env.MONGODB_URI?.trim()) missing.push("MONGODB_URI");
  if (!process.env.AUTH_SECRET?.trim()) missing.push("AUTH_SECRET");
  return { valid: missing.length === 0, missing };
}
