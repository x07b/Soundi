"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Turnstile } from "@/components/turnstile";

export function BuyForm({ prices, siteKey }: {
  prices: { currency: string; label: string }[];
  siteKey: string;
}) {
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inProgress = useRef(false);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inProgress.current) return;
    setError("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const confirmEmail = String(form.get("confirmEmail") ?? "");
    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError("The two email addresses must match.");
      return;
    }
    if (!token) {
      setError("Complete the verification to continue.");
      return;
    }

    inProgress.current = true;
    setSubmitting(true);
    // Open the tab while the click still permits it. Customers with a popup blocker can pay from the order page.
    let paymentTab: Window | null = null;
    try {
      paymentTab = window.open("about:blank", "_blank");
      if (paymentTab) {
        paymentTab.opener = null;
        paymentTab.document.title = "Opening Konnect";
        paymentTab.document.body.textContent = "Opening secure Konnect checkout…";
      }
    } catch {
      paymentTab?.close();
      paymentTab = null;
    }

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"), email, confirmEmail, currency: form.get("currency"), token,
        }),
      });
      const result = await response.json() as { error?: string; orderUrl?: string; paymentUrl?: string };
      if (!response.ok || !result.orderUrl || !result.paymentUrl) {
        throw new Error(result.error ?? "Checkout could not start. Please try again.");
      }

      if (paymentTab && !paymentTab.closed) {
        try {
          paymentTab.location.replace(result.paymentUrl);
        } catch {
          paymentTab.close();
        }
      }
      window.location.replace(result.orderUrl);
    } catch (cause) {
      paymentTab?.close();
      setError(cause instanceof Error && cause.name === "Error"
        ? cause.message
        : "Checkout could not start. Please try again.");
      setToken("");
      setResetKey((previous) => previous + 1);
      inProgress.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form className="form-card form-stack" onSubmit={checkout}>
      <label className="form-field">
        Full name
        <input className="form-input" name="name" autoComplete="name" maxLength={120} required />
      </label>
      <label className="form-field">
        Email address
        <input className="form-input" name="email" type="email" autoComplete="email" maxLength={64} required />
      </label>
      <label className="form-field">
        Confirm email address
        <input className="form-input" name="confirmEmail" type="email" autoComplete="off" maxLength={64} required />
      </label>
      <label className="form-field">
        Pay in
        <select className="form-input" name="currency" required>
          {prices.map(({ currency, label }) => <option key={currency} value={currency}>{label}</option>)}
        </select>
      </label>
      <Turnstile siteKey={siteKey} action="buy" onToken={setToken} resetKey={resetKey} />
      {error && <p className="form-feedback" role="alert">{error}</p>}
      <p className="text-sm opacity-80">Konnect opens in a new tab and accepts cards, e-DINAR, and Konnect Wallet. Keep your Soundi order tab open for your license.</p>
      <div>
        <button className="button button-primary disabled:cursor-wait disabled:opacity-60" type="submit" disabled={submitting}>
          {submitting ? "Opening checkout…" : "Continue to payment"}
        </button>
      </div>
      <p className="text-sm opacity-80">
        By continuing, you agree to the <Link className="underline underline-offset-2" href="/terms">terms</Link> and <Link className="underline underline-offset-2" href="/refunds">refund policy</Link>.
      </p>
    </form>
  );
}
