import { createHash, timingSafeEqual } from "node:crypto";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function adminEnabled() {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);
}

export function adminAuthorized(authorization: string | null) {
  if (!adminEnabled() || !authorization || authorization.length > 4096) return false;
  const match = /^Basic ([A-Za-z\d+/]+={0,2})$/i.exec(authorization);
  if (!match) return false;
  const credentials = Buffer.from(match[1], "base64").toString("utf8");
  return timingSafeEqual(digest(credentials), digest(`${process.env.ADMIN_USERNAME}:${process.env.ADMIN_PASSWORD}`));
}

export function adminChallenge() {
  return new Response(adminEnabled() ? "Sign in to Soundi administration." : "Page not found.", {
    status: adminEnabled() ? 401 : 404,
    headers: {
      "Cache-Control": "private, no-store",
      ...(adminEnabled() ? { "WWW-Authenticate": 'Basic realm="Soundi Admin", charset="UTF-8"' } : {}),
    },
  });
}
