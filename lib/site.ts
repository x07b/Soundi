import { isIP } from "node:net";
import { z } from "zod";

const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const githubInstaller = "https://github.com/x07b/Soundi/releases/download/v7.0/SoundiSetup-7.0.exe";

function vercelSiteOrigin() {
  if (!process.env.VERCEL) return undefined;
  const projectHost = process.env.VERCEL_ENV === "preview"
    ? process.env.VERCEL_BRANCH_URL
    : process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const host = projectHost || process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : undefined;
}

export function getSiteUrl() {
  const configured = process.env.SITE_URL?.trim() || vercelSiteOrigin() || "http://localhost:3000";
  const url = new URL(configured);
  const local = !process.env.VERCEL && loopbackHosts.has(url.hostname);
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:"))
    || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("SITE_URL must be an HTTPS origin, or a local HTTP origin for development.");
  }
  return url;
}

export function trustedHttps(request: Request) {
  const incoming = new URL(request.url);
  if (incoming.protocol === "https:") return true;
  if (process.env.VERCEL || process.env.TRUST_PROXY === "1") {
    return request.headers.get("x-forwarded-proto") === "https";
  }
  const site = getSiteUrl();
  return site.protocol === "http:" && loopbackHosts.has(incoming.hostname);
}

export function clientIp(request: Request) {
  const header = process.env.VERCEL
    ? request.headers.get("x-vercel-forwarded-for")
    : process.env.TRUST_PROXY === "1" ? request.headers.get("x-real-ip") : null;
  const candidate = header?.trim() ?? "";
  return isIP(candidate) ? candidate : "unknown";
}

export function sameOrigin(request: Request) {
  return request.headers.get("origin") === getSiteUrl().origin;
}

export function storageDownload() {
  const value = process.env.SOUNDI_DOWNLOAD_URL?.trim();
  if (!value && process.env.VERCEL) return new URL(githubInstaller);
  if (!value) return null;
  const url = new URL(z.url({ protocol: /^https$/ }).parse(value));
  if (url.username || url.password) throw new Error("Use a public installer URL.");
  return url;
}
