import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "./db";
import { clientIp, getSiteUrl } from "./site";

export { clientIp, getSiteUrl, sameOrigin, trustedHttps } from "./site";

export async function rateLimit(scope: string, value: string, maximum: number, windowSeconds: number) {
  const now = Date.now();
  const interval = windowSeconds * 1000;
  const window = Math.floor(now / interval);
  const key = createHash("sha256").update(JSON.stringify([scope, value, window])).digest("hex");
  const expiresAt = new Date((window + 1) * interval);
  const bucket = await db.rateBucket.upsert({
    where: { key },
    create: { key, count: 1, expiresAt },
    update: { count: { increment: 1 } },
  });

  if (Math.random() < 1 / 64) {
    await db.rateBucket.deleteMany({ where: { expiresAt: { lte: new Date(now) } } })
      .catch(() => undefined);
  }
  return bucket.count <= maximum;
}

export async function readJson(request: Request, maxBytes = 8192): Promise<unknown> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json" || !request.body
    || Number(request.headers.get("content-length")) > maxBytes) {
    throw new Error("Invalid JSON request.");
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Request body is too large.");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

const challengeResult = z.object({
  success: z.boolean(),
  hostname: z.string().optional(),
  action: z.string().optional(),
});

export async function verifyTurnstile(token: string, request: Request, action: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret || token.length > 2048 || !token) return false;
  const site = getSiteUrl();
  const local = site.protocol === "http:" || ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname);
  const isTestSecret = /^[123]x0{31}AA$/.test(secret);
  if (isTestSecret && !local && process.env.KONNECT_MODE !== "sandbox") return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = clientIp(request);
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return false;
    const result = challengeResult.safeParse(await response.json());
    return result.success && result.data.success
      && (isTestSecret || (result.data.hostname === site.hostname && result.data.action === action));
  } catch {
    return false;
  }
}
