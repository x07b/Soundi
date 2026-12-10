"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LicenseActions({ serial, revoked, activated }: {
  serial: string;
  revoked: boolean;
  activated: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function change(action: "revoke" | "reset") {
    setBusy(true);
    setFeedback("");
    try {
      const response = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serial, action }),
      });
      if (!response.ok) throw new Error();
      setFeedback(action === "revoke" ? "Key revoked." : "PC reset.");
      router.refresh();
    } catch {
      setFeedback("The license could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-actions">
      {!revoked && <button type="button" disabled={busy} onClick={() => {
        if (window.confirm(`Revoke license ${serial}?`)) void change("revoke");
      }}>Revoke key</button>}
      {activated && <button type="button" disabled={busy} onClick={() => {
        if (window.confirm(`Clear the activated PC for license ${serial}?`)) void change("reset");
      }}>Reset PC</button>}
      {feedback && <span role="status">{feedback}</span>}
    </div>
  );
}
