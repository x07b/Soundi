import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, Menu } from "lucide-react";

const navigation = [
  { href: "/#features", label: "Features" },
  { href: "/#player", label: "Player" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

function Brand() {
  return (
    <Link href="/" className="site-brand">
      <Image src="/brand/soundi.png" alt="" width={34} height={34} sizes="34px" />
      <span>Soundi</span>
    </Link>
  );
}

function NavigationLinks() {
  return navigation.map(({ href, label }) => (
    <li key={href}>
      <Link href={href}>{label}</Link>
    </li>
  ));
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-shell header-content">
        <Brand />
        <nav className="desktop-navigation" aria-label="Main navigation">
          <ul><NavigationLinks /></ul>
        </nav>
        <div className="header-actions">
          <a href="/download" className="button button-secondary header-download">
            <ArrowDownToLine size={15} aria-hidden="true" /> Download
          </a>
          <details className="mobile-navigation">
            <summary aria-label="Navigation"><Menu size={21} aria-hidden="true" /></summary>
            <nav aria-label="Main navigation">
              <ul><NavigationLinks /></ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-shell footer-content">
        <div>
          <Brand />
          <p>Audio control for Windows.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="footer-links">
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/refunds">Refund policy</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
