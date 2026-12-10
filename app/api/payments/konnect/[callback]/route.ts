import { konnectReference } from "@/lib/konnect";
import { matchesWebhookToken, orderToken } from "@/lib/order-access";
import { orderByPaymentReference, reconcileOrder } from "@/lib/orders";
import { clientIp, rateLimit, trustedHttps } from "@/lib/security";

export const runtime = "nodejs";

function empty(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request, { params }: { params: Promise<{ callback: string }> }) {
  if (!trustedHttps(request)) return empty(403);
  const { callback } = await params;
  const references = new URL(request.url).searchParams.getAll("payment_ref");
  const reference = konnectReference.safeParse(references[0]);
  if (!orderToken.safeParse(callback).success || references.length !== 1 || !reference.success) {
    return empty(404);
  }

  try {
    if (!await rateLimit("konnect-webhook-ip", clientIp(request), 120, 60)) return empty(429);
    const order = await orderByPaymentReference(reference.data);
    if (!order || order.paymentProvider !== "konnect" || !matchesWebhookToken(callback, order.webhookTokenHash)) {
      return empty(404);
    }
    if (!await rateLimit("konnect-webhook", reference.data, 12, 60)) return empty(429);

    // Konnect documents an unsigned notification. The authenticated details call decides payment status.
    const result = await reconcileOrder(order);
    return empty(result.status === "paid" && !result.emailSent ? 503 : 204);
  } catch {
    return empty(503);
  }
}
