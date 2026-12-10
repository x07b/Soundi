import type { ReactNode } from "react";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="inner-page inner-page--narrow">
      <h1>{title}</h1>
      <div className="legal-copy">
        <p className="legal-draft">Draft, review with a lawyer.</p>
        {children}
      </div>
    </main>
  );
}
