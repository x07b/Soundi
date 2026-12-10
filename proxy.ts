import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { adminAuthorized, adminChallenge } from "@/lib/admin-auth";
import { getSiteUrl, trustedHttps } from "@/lib/site";

export function proxy(request: NextRequest) {
  const site = getSiteUrl();
  if (!trustedHttps(request)) {
    if (site.protocol !== "https:" || !["GET", "HEAD"].includes(request.method)) {
      return new NextResponse("Use HTTPS for this request.", { status: 400 });
    }
    const target = new URL(site);
    target.pathname = request.nextUrl.pathname;
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 308);
  }

  if (request.nextUrl.pathname === "/admin" && !adminAuthorized(request.headers.get("authorization"))) {
    return adminChallenge();
  }

  const nonce = randomBytes(18).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const turnstile = "https://challenges.cloudflare.com";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${turnstile}${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${turnstile}${dev ? " ws: wss:" : ""}`,
    `frame-src ${turnstile}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(site.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-soundi-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  if (request.nextUrl.pathname.startsWith("/order/") || request.nextUrl.pathname === "/admin") {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|screenshots/).*)"],
};
