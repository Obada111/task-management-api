import type { SignOptions } from "jsonwebtoken";

const DEFAULT_JWT_EXPIRES_IN = "7d";
const DEVELOPMENT_FALLBACK_SECRET = "task-management-development-secret";
const MIN_PRODUCTION_SECRET_LENGTH = 32;
const INSECURE_SECRETS = new Set([
  DEVELOPMENT_FALLBACK_SECRET,
  "replace-with-a-long-random-secret",
  "replace-with-at-least-32-random-characters",
]);

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();

  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < MIN_PRODUCTION_SECRET_LENGTH || INSECURE_SECRETS.has(secret)) {
      throw new Error(
        `JWT_SECRET must be set to a strong value of at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`
      );
    }

    return secret;
  }

  return secret || DEVELOPMENT_FALLBACK_SECRET;
}

export function getJwtExpiresIn(): SignOptions["expiresIn"] {
  return (process.env.JWT_EXPIRES_IN?.trim() || DEFAULT_JWT_EXPIRES_IN) as SignOptions["expiresIn"];
}

export function assertJwtConfiguration(): void {
  // Reads and validates the configured secret without logging it. Production
  // throws here, before the database connects or the listener starts.
  getJwtSecret();
}
