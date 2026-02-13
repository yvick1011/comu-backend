import crypto from "crypto";

const DEFAULT_TOKEN_TTL = 24 * 60 * 60 * 1000; // 24h

export function generateEmailToken(
  ttl: number = DEFAULT_TOKEN_TTL
) {
  const rawToken = crypto.randomBytes(32).toString("hex");

  const tokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const expiresAt = new Date(Date.now() + ttl);

  return {
    rawToken,
    tokenHash,
    expiresAt,
  };
}

export function hashEmailToken(rawToken: string): string {
  return crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
}