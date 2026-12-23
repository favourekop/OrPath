import "server-only";
import { createHash, randomBytes } from "node:crypto";

export function createApiSecret() {
  const secret = `orp_live_${randomBytes(32).toString("base64url")}`;
  return {
    secret,
    prefix: secret.slice(0, 16),
    hash: createHash("sha256").update(secret).digest("hex"),
  };
}

export function hashApiSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}
