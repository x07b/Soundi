import { access } from "node:fs/promises";
import { join } from "node:path";
import { storageDownload } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const filename = "SoundiSetup-7.0.exe";

export async function GET() {
  try {
    const storageUrl = storageDownload();
    if (storageUrl) return Response.redirect(storageUrl, 302);
    await access(join(process.cwd(), "public", "downloads", filename));
    return new Response(null, { status: 302, headers: { Location: `/downloads/${filename}` } });
  } catch {
    return new Response("The Soundi installer is temporarily unavailable.", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
