import type { Metadata } from "next";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ?? "";
  return (
    <main className="inner-page inner-page--narrow">
      <p className="section-label">Soundi support</p>
      <h1>Contact</h1>
      <p className="inner-page-intro">
        Ask about your order, moving your Pro key to a new PC, or getting Soundi working on Windows.
      </p>
      <ContactForm siteKey={siteKey} />
    </main>
  );
}
