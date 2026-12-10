import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteHeader, SiteFooter } from "@/components/site-header";
import { SecurityNonce } from "@/components/turnstile";
import "./globals.css";
import "./forms.css";

export const metadata: Metadata = {
  title: { default: "Soundi — Your sound, your way", template: "%s | Soundi" },
  description: "Control the volume of every Windows app, protect your hearing and play your music with Soundi.",
  icons: { icon: { url: "/brand/soundi-32.png", sizes: "32x32", type: "image/png" } },
  openGraph: {
    type: "website",
    title: "Soundi — Your sound, your way",
    description: "Per-app volume, hearing protection and music for Windows.",
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-soundi-nonce") ?? undefined;
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/brand/Manrope-Variable.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        <div id="main-content" tabIndex={-1}>
          <SecurityNonce nonce={nonce}>{children}</SecurityNonce>
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
