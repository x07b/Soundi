import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <section>
        <h2>Soundi Free and Soundi Pro</h2>
        <p>Soundi Free is available for Windows. Soundi Pro is a one-time purchase for one PC per key. The price and billing currency are shown before you pay. Roadmap features are planned and may change.</p>
      </section>
      <section>
        <h2>Delivery and activation</h2>
        <p>After payment is verified, we display your Pro key on your private order page and send it to the email you supplied. Keep your key and order link private. Initial activation needs an internet connection. Contact support to request a PC transfer.</p>
      </section>
      <section>
        <h2>Third-party software</h2>
        <p>Some sound-routing features use the optional VB-CABLE driver from VB-Audio. Follow the provider’s installation instructions and license terms.</p>
      </section>
      <section>
        <h2>Support and consumer rights</h2>
        <p>See the <Link href="/refunds">refund policy</Link> for refund requests and <Link href="/contact">contact Soundi</Link> for help. Your mandatory consumer rights apply.</p>
      </section>
    </LegalPage>
  );
}
