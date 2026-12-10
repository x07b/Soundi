import { z } from "zod";
import { orderToken, orderTokenHash } from "@/lib/order-access";
import { orderByToken, reconcileOrder } from "@/lib/orders";
import { clientIp, rateLimit, readJson, sameOrigin, trustedHttps } from "@/lib/security";

export const runtime = "nodejs";

const statusInput = z.strictObject({ token: orderToken });

export async function POST(request: Request) {
  if (!trustedHttps(request) || !sameOrigin(request)) {
    return Response.json({ error: "Please open your order again." }, { status: 403 });
  }
  const input = statusInput.safeParse(await readJson(request, 1_024).catch(() => null));
  if (!input.success) return Response.json({ error: "Order link not found." }, { status: 404 });

  const { token } = input.data;
  try {
    if (!await rateLimit("order-status-ip", clientIp(request), 24, 60)
      || !await rateLimit("order-status", orderTokenHash(token), 5, 60)) {
      return Response.json({ error: "Wait a minute before checking again." }, { status: 429 });
    }
    const order = await orderByToken(token);
    if (!order) return Response.json({ error: "Order link not found." }, { status: 404 });
    return Response.json(await reconcileOrder(order), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "We could not check your order. Please try again." }, { status: 503 });
  }
}
