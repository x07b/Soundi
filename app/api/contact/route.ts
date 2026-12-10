import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit, readJson, sameOrigin, trustedHttps, verifyTurnstile } from "@/lib/security";

export const runtime = "nodejs";

const messageSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  subject: z.string().trim().min(1).max(120),
  message: z.string().trim().min(10).max(3000),
  token: z.string().min(1).max(2048),
});

const error = (message: string, status: number) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  if (!trustedHttps(request) || !sameOrigin(request)) return error("Open the contact form on Soundi.", 403);
  try {
    if (!(await rateLimit("contact", clientIp(request), 8, 600))) {
      return error("Too many messages. Try again in a few minutes.", 429);
    }
    const result = messageSchema.safeParse(await readJson(request, 16_384).catch(() => null));
    if (!result.success) return error("Check the contact form and try again.", 400);
    const { token, ...message } = result.data;
    if (!(await verifyTurnstile(token, request, "contact"))) {
      return error("Verification expired or failed. Try again.", 400);
    }
    await db.contactMessage.create({ data: message });
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return error("Your message could not be sent. Try again later.", 503);
  }
}
