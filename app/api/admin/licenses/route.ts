import { z } from "zod";
import { adminAuthorized, adminChallenge } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { clientIp, rateLimit, readJson, sameOrigin, trustedHttps } from "@/lib/security";

export const runtime = "nodejs";

const input = z.strictObject({
  serial: z.string().regex(/^[a-f0-9]{12}$/),
  action: z.enum(["revoke", "reset"]),
});

export async function POST(request: Request) {
  if (!trustedHttps(request) || !sameOrigin(request)) return new Response(null, { status: 403 });
  if (!adminAuthorized(request.headers.get("authorization"))) return adminChallenge();
  try {
    if (!(await rateLimit("admin-license", clientIp(request), 60, 60))) return new Response(null, { status: 429 });
    const result = input.safeParse(await readJson(request, 1024).catch(() => null));
    if (!result.success) return new Response(null, { status: 400 });
    const { serial, action } = result.data;
    const saved = await db.license.updateMany({
      where: { serial },
      data: action === "revoke" ? { revoked: true } : { pc: null, activatedAt: null },
    });
    return new Response(null, { status: saved.count === 1 ? 204 : 404 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
