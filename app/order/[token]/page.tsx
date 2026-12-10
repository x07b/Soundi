import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { orderToken } from "@/lib/order-access";
import { orderByToken } from "@/lib/orders";
import { CopyKey, OrderStatusButton } from "./order-actions";

export const metadata: Metadata = {
  title: "Your Soundi Pro order",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!orderToken.safeParse(token).success) notFound();
  const order = await orderByToken(token);
  if (!order) notFound();

  const license = order.status === "PAID" ? order.license : null;
  const paymentOpen = order.status === "PENDING" && order.paymentUrl;

  return (
    <main className="inner-page inner-page--narrow">
      <p className="section-label">Soundi Pro order</p>
      <h1>
        {license ? "Your Soundi Pro key" : paymentOpen ? "Complete your payment" : "Order unavailable"}
      </h1>
      <div className="form-card form-stack">
        {license ? (
          license.revoked ? (
            <p>This license was revoked. Contact Soundi support if you need help.</p>
          ) : (
            <>
              <p>Payment confirmed. Open Soundi on the PC you want to activate and enter your key and checkout email in the Pro activation screen.</p>
              <div className="form-field">
                <span>License key</span>
                <code className="form-input block select-all wrap-anywhere whitespace-pre-wrap">{license.key}</code>
              </div>
              <div><CopyKey value={license.key} /></div>
              <p className="text-sm opacity-80">Checkout email <strong className="wrap-anywhere">{order.email}</strong></p>
              {order.emailSentAt ? (
                <p className="text-sm opacity-80">We emailed your key to the address above.</p>
              ) : <OrderStatusButton token={token} action="email" />}
            </>
          )
        ) : paymentOpen ? (
          <>
            <p>Pay in the Konnect tab. Return here and check your order once you finish.</p>
            <div className="flex flex-wrap items-start gap-3">
              <a className="button button-primary" href={order.paymentUrl ?? undefined} target="_blank" rel="noopener noreferrer">Open Konnect checkout</a>
              <OrderStatusButton token={token} action="payment" />
            </div>
          </>
        ) : (
          <p>We could not open a payment for this order. You can return to checkout or contact Soundi support.</p>
        )}
        {order.status !== "FAILED" && <p className="text-sm opacity-80">Keep this private order link for your records.</p>}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {order.status === "FAILED" && <Link className="button button-primary" href="/buy">Return to checkout</Link>}
        <Link className="button button-secondary" href="/contact">Contact support</Link>
      </div>
    </main>
  );
}
