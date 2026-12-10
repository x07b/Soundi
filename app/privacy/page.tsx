import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <section>
        <h2>Desktop audio and activation</h2>
        <p>Soundi processes your audio on your Windows PC. Pro activation sends your license key, purchase email and a PC code derived from your Windows installation identifier to Soundi. The signed activation is stored on your PC for offline use.</p>
        <p>If you enable Azure Speech and consent to cloud recognition, Soundi sends the Assistant command after the wake word to Microsoft Azure for transcription.</p>
        <p>If you enable the optional Claude integration with your own API key, it may send command text and app, device or profile names to Anthropic for interpretation.</p>
      </section>
      <section>
        <h2>Orders and support</h2>
        <p>We use your name, email, order and license details to process purchases, deliver keys, prevent duplicate activations and respond to support requests. Contact submissions are available to Soundi support. We use request information to protect public endpoints from abuse.</p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>Konnect handles payment details. Soundi receives payment references and verification results. Resend delivers license emails. Cloudflare Turnstile processes challenge information to protect our forms. Our hosting and database providers store or transmit the information needed to operate this site.</p>
      </section>
      <section>
        <h2>Questions about your data</h2>
        <p>Use the <Link href="/contact">contact form</Link> to ask about access, correction, deletion or retention of your information.</p>
      </section>
    </LegalPage>
  );
}
