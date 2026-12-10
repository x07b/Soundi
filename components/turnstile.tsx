"use client";

import Script from "next/script";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Widget = {
  render: (element: HTMLElement, options: {
    sitekey: string;
    action: string;
    theme: "dark";
    size: "flexible";
    appearance: "interaction-only";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
  }) => string;
  remove: (id: string) => void;
};

const NonceContext = createContext<string | undefined>(undefined);

export function SecurityNonce({ nonce, children }: { nonce?: string; children: ReactNode }) {
  return <NonceContext.Provider value={nonce}>{children}</NonceContext.Provider>;
}

export function Turnstile({ siteKey, action, onToken, resetKey = 0 }: {
  siteKey: string;
  action: string;
  onToken: (token: string) => void;
  resetKey?: number;
}) {
  const nonce = useContext(NonceContext);
  const host = useRef<HTMLDivElement>(null);
  const tokenCallback = useRef(onToken);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => { tokenCallback.current = onToken; }, [onToken]);
  useEffect(() => {
    const widget = (window as Window & { turnstile?: Widget }).turnstile;
    if (!ready || !widget || !host.current || !siteKey) return;
    const id = widget.render(host.current, {
      sitekey: siteKey,
      action,
      theme: "dark",
      size: "flexible",
      appearance: "interaction-only",
      callback: (token) => { setFailed(false); tokenCallback.current(token); },
      "expired-callback": () => tokenCallback.current(""),
      "error-callback": () => { setFailed(true); tokenCallback.current(""); },
    });
    return () => widget.remove(id);
  }, [action, ready, resetKey, siteKey]);

  if (!siteKey) return null;
  return <>
    <Script
      id="soundi-turnstile"
      nonce={nonce}
      src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setReady(true)}
      onError={() => setFailed(true)}
    />
    <div ref={host} />
    {failed && <p className="form-feedback" role="status">Verification could not load. Try refreshing this page.</p>}
  </>;
}
