import type { VerifiedLicense } from "./license";

export class ActivationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type StoredLicense = { key: string; pc: string | null; revoked: boolean };

export type ActivationRepository = {
  find(serial: string): Promise<StoredLicense | null>;
  enroll(license: VerifiedLicense): Promise<void>;
  bind(license: VerifiedLicense, pc: string): Promise<boolean>;
};

export async function activateLicense(
  license: VerifiedLicense,
  pc: Buffer,
  repository: ActivationRepository,
  signActivation: (serial: string, pc: Buffer) => string,
) {
  const pcHex = pc.toString("hex");
  for (let attempt = 0; attempt < 3; attempt++) {
    const saved = await repository.find(license.serial);
    if (!saved) {
      await repository.enroll(license);
      continue;
    }
    if (saved.key !== license.key) {
      throw new ActivationError("This key isn't valid. Contact Soundi support.", 400);
    }
    if (saved.revoked) {
      throw new ActivationError("This key was turned off. Contact Soundi support.", 403);
    }
    if (saved.pc && saved.pc !== pcHex) {
      throw new ActivationError("This key is already activated on another PC. Contact Soundi support to move it.", 409);
    }
    const activation = signActivation(license.serial, pc);
    if (saved.pc === pcHex || await repository.bind(license, pcHex)) return { activation };
  }
  throw new ActivationError("Activation is busy. Try again in a moment.", 503);
}
