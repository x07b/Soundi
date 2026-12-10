import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundsPage() {
  return (
    <LegalPage title="Refund policy">
      <section>
        <h2>Request a refund</h2>
        <p>Use the <Link href="/contact">contact form</Link> with the email used at checkout, your payment reference if available and the reason for your request. Keep your key, private order link and card details out of the message.</p>
      </section>
      <section>
        <h2>Review and processing</h2>
        <p>We review duplicate purchases, delivery issues and other requests under the consumer rules that apply to your purchase. Where a refund is due, we arrange it through the payment provider and tell you what to expect. A refunded key may be revoked.</p>
      </section>
    </LegalPage>
  );
}
