"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export function CopyKey({ value }: { value: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Select the key above to copy it.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className="button button-secondary" type="button" onClick={copy}>Copy key</button>
      <p className="text-sm" role="status">{message}</p>
    </div>
  );
}

export function OrderStatusButton({ token, action }: { token: string; action: "payment" | "email" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const inProgress = useRef(false);
  const lastCheckAt = useRef(0);

  const check = useCallback(async () => {
    if (inProgress.current) return;
    inProgress.current = true;
    lastCheckAt.current = Date.now();
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/checkout/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json() as { status?: string; error?: string; emailSent?: boolean };
      if (!response.ok) {
        setMessage(result.error ?? "We could not check your order. Try again.");
      } else if (result.status === "pending") {
        setMessage("Konnect has not confirmed payment yet. Check again in a moment.");
      } else if (action === "email" && !result.emailSent) {
        setMessage("We could not email your key yet. You can copy it above.");
      } else {
        router.refresh();
      }
    } catch {
      setMessage("We could not check your order. Try again.");
    } finally {
      inProgress.current = false;
      setLoading(false);
    }
  }, [action, router, token]);

  useEffect(() => {
    if (action !== "payment") return;
    function checkOnReturn() {
      if (document.visibilityState === "visible" && Date.now() - lastCheckAt.current >= 15_000) {
        void check();
      }
    }
    window.addEventListener("focus", checkOnReturn);
    document.addEventListener("visibilitychange", checkOnReturn);
    return () => {
      window.removeEventListener("focus", checkOnReturn);
      document.removeEventListener("visibilitychange", checkOnReturn);
    };
  }, [action, check]);

  return (
    <div>
      <button className="button button-secondary disabled:opacity-60" type="button" onClick={check} disabled={loading}>
        {loading ? "Checking…" : action === "payment" ? "Check payment" : "Email my key"}
      </button>
      <p className="mt-2 max-w-xs text-sm" role="status">{message}</p>
    </div>
  );
}
