import { NextResponse } from "next/server";
import { z } from "zod";
import { activateLicense, ActivationError, type ActivationRepository } from "@/lib/activation";
import { db } from "@/lib/db";
import { getLicenseSigner, LicenseError, parsePcCode, verifyLicense, verifyLicenseEmail } from "@/lib/license";
import { clientIp, rateLimit, readJson } from "@/lib/security";

export const runtime = "nodejs";

const requestSchema = z.object({
  key: z.string().min(1).max(600),
  email: z.string().min(1).max(254),
  pc: z.string().min(1).max(64),
}).strict();

const repository: ActivationRepository = {
  find(serial) {
    return db.license.findUnique({ where: { serial }, select: { key: true, pc: true, revoked: true } });
  },
  async enroll(license) {
    try {
      // Desktop v3 keys issued before the website can be enrolled on first activation.
      await db.license.create({ data: license });
    } catch (error) {
      if (typeof error !== "object" || error === null || !("code" in error) || error.code !== "P2002") {
        throw error;
      }
    }
  },
  async bind({ serial, key }, pc) {
    const result = await db.license.updateMany({
      where: { serial, key, revoked: false, pc: null },
      data: { pc, activatedAt: new Date() },
    });
    return result.count === 1;
  },
};

export async function POST(request: Request) {
  try {
    if (!await rateLimit("activate-ip", clientIp(request), 30, 60)) {
      return NextResponse.json({ error: "Too many activation attempts. Try again later." }, {
        status: 429,
        headers: { "Retry-After": "60" },
      });
    }

    const payload = requestSchema.safeParse(await readJson(request, 4096).catch(() => null));
    if (!payload.success) {
      return NextResponse.json({ error: "Enter a Soundi key, email and PC code." }, { status: 400 });
    }
    const { key, email, pc } = payload.data;
    const license = verifyLicense(key);
    if (!await rateLimit("activate-key", license.serial, 12, 3600)) {
      return NextResponse.json({ error: "Too many attempts for this key. Try again later." }, {
        status: 429,
        headers: { "Retry-After": "3600" },
      });
    }

    verifyLicenseEmail(license, email);
    const pcBytes = parsePcCode(pc);
    const { signActivation } = getLicenseSigner();
    const result = await activateLicense(license, pcBytes, repository, signActivation);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ActivationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof LicenseError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Activation is unavailable right now. Try again later." }, { status: 503 });
  }
}
