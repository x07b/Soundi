import type { Metadata } from "next";
import Link from "next/link";
import { checkoutAvailable } from "@/lib/orders";
import { getPrices } from "@/lib/pricing";
import { BuyForm } from "./buy-form";

export const metadata: Metadata = { title: "Buy Soundi Pro" };
export const dynamic = "force-dynamic";

export default function BuyPage() {
  const { TND, EUR } = getPrices();
  const prices = [
    ...(TND ? [{ currency: "TND", label: TND.label }] : []),
    ...(EUR ? [{ currency: "EUR", label: EUR.label }] : []),
  ];
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ?? "";

  return (
    <main className="inner-page inner-page--narrow">
      <p className="section-label">Your purchase</p>
      <h1>Buy Soundi Pro</h1>
      <p className="inner-page-intro">One-time purchase. One key = one PC.</p>

      {checkoutAvailable() && prices.length ? (
        <BuyForm prices={prices} siteKey={siteKey} />
      ) : (
        <div className="form-card form-stack">
          <p>Checkout is currently unavailable.</p>
          <div><Link className="button button-secondary" href="/contact">Contact support</Link></div>
        </div>
      )}
    </main>
  );
}
