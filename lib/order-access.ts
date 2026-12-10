import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const orderToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export function newOrderToken() {
  return randomBytes(32).toString("base64url");
}

export function orderTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function matchesWebhookToken(candidate: string, expectedHash: string | null) {
  return Boolean(expectedHash && /^[0-9a-f]{64}$/.test(expectedHash)
    && orderToken.safeParse(candidate).success
    && timingSafeEqual(Buffer.from(orderTokenHash(candidate), "hex"), Buffer.from(expectedHash, "hex")));
}
