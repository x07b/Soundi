import { checkoutAvailable, checkoutInput, startOrder } from "@/lib/orders";
import { clientIp, rateLimit, readJson, sameOrigin, trustedHttps, verifyTurnstile } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!trustedHttps(request) || !sameOrigin(request)) {
    return Response.json({ error: "Please open Soundi checkout again." }, { status: 403 });
  }
  const input = checkoutInput.safeParse(await readJson(request, 8_192).catch(() => null));
  if (!input.success) {
    return Response.json({ error: input.error.issues[0]?.message ?? "Check your checkout details." }, { status: 400 });
  }

  try {
    if (!await rateLimit("buy", clientIp(request), 6, 600)) {
      return Response.json({ error: "Too many checkout attempts. Try again in a few minutes." }, { status: 429 });
    }
    if (!checkoutAvailable()) {
      return Response.json({ error: "Checkout is temporarily unavailable." }, { status: 503 });
    }
    if (!await verifyTurnstile(input.data.token, request, "buy")) {
      return Response.json({ error: "Complete the verification and try again." }, { status: 400 });
    }
    return Response.json(await startOrder(input.data), {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "Checkout could not start. Please try again." }, { status: 503 });
  }
}
