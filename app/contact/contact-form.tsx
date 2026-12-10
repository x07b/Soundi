"use client";

import { useState, type FormEvent } from "react";
import { Turnstile } from "@/components/turnstile";

export function ContactForm({ siteKey }: { siteKey: string }) {
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    setBusy(true);
    setError("");
    const details = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, token }),
      });
      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || "Your message could not be sent. Try again.");
      }
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your message could not be sent. Try again.");
      setToken("");
      setResetKey((previous) => previous + 1);
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p className="form-card form-success" role="status">Your message has been sent.</p>;
  if (!siteKey) return <p className="form-card" role="status">The contact form is currently unavailable.</p>;

  return (
    <form className="form-card form-stack" autoComplete="on" onSubmit={submit}>
      <label className="form-field">Name
        <input className="form-input" name="name" autoComplete="name" required maxLength={100} />
      </label>
      <label className="form-field">Email
        <input className="form-input" name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      <label className="form-field">Subject
        <input className="form-input" name="subject" required maxLength={120} />
      </label>
      <label className="form-field">Message
        <textarea className="form-input" name="message" required minLength={10} maxLength={3000} rows={6} />
      </label>
      <Turnstile siteKey={siteKey} action="contact" onToken={setToken} resetKey={resetKey} />
      <button className="button button-primary" type="submit" disabled={!token || busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
      {error && <p className="form-feedback" role="alert">{error}</p>}
    </form>
  );
}
