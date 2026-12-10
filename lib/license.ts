import { createPrivateKey, createPublicKey, randomBytes, sign, verify } from "node:crypto";

export const SOUNDI_PUBLIC_KEY = "d3a0a5e0f25d6ac33878890794b4f5c987516ca537d8325482609af2e678ba96";

const PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
const SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const EPOCH = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;
const SIGNATURE_LENGTH = 64;
const HEADER_LENGTH = 9;
const PC_LENGTH = 10;
const EMAIL_LENGTH = 64;
const NAME_LENGTH = 48;
const PYTHON_SPACE = "\\p{White_Space}\\u001c-\\u001f";
const TRIM_SPACE = new RegExp(`^[${PYTHON_SPACE}]+|[${PYTHON_SPACE}]+$`, "gu");
const CODE_SEPARATORS = new RegExp(`[${PYTHON_SPACE}-]`, "gu");
const MAIL_PART = `[^@${PYTHON_SPACE}]`;
const EMAIL_FORMAT = new RegExp(`^${MAIL_PART}{1,64}@${MAIL_PART}{1,190}\\.${MAIL_PART}{2,24}$`, "u");
const BAD_EMAIL = "Type the email you used to buy Soundi Pro.";
const BAD_KEY = "That doesn't look like a Soundi key.";

export class LicenseError extends Error {}

type Buyer = { email: string; name: string };

export type VerifiedLicense = Buyer & {
  key: string;
  serial: string;
  issuedAt: Date;
};

export function normalizeLicenseEmail(input: string): string {
  const email = input.replace(TRIM_SPACE, "").toLowerCase();
  if (!EMAIL_FORMAT.test(email) || email.includes("\0") || Buffer.byteLength(email) > EMAIL_LENGTH) {
    throw new LicenseError(BAD_EMAIL);
  }
  return email;
}

export function normalizeLicenseBuyer(buyer: Buyer): Buyer {
  const email = normalizeLicenseEmail(buyer.email);
  const name = buyer.name.replace(TRIM_SPACE, "") || email;
  // The desktop parser applies its original minimum payload size to both key versions.
  if (Buffer.byteLength(name) + Buffer.byteLength(email) < PC_LENGTH - 1) {
    throw new LicenseError("Enter your full name to purchase Soundi Pro.");
  }
  return { email, name };
}

function encodeBase32(bytes: Buffer): string {
  let encoded = "";
  let bits = 0;
  let pending = 0;
  for (const byte of bytes) {
    pending = (pending << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      encoded += BASE32[(pending >> bits) & 31];
    }
    pending &= (1 << bits) - 1;
  }
  if (bits > 0) encoded += BASE32[pending << (5 - bits)];
  return encoded;
}

function decodeBase32(encoded: string): Buffer {
  const decoded = Buffer.alloc(Math.floor((encoded.length * 5) / 8));
  let bits = 0;
  let pending = 0;
  let offset = 0;
  for (const digit of encoded) {
    pending = (pending << 5) | BASE32.indexOf(digit);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      decoded[offset++] = pending >> bits;
      pending &= (1 << bits) - 1;
    }
  }
  return decoded;
}

function formatKey(blob: Buffer): string {
  const groups = encodeBase32(blob).match(/.{1,5}/g);
  return `SOUNDI-${groups?.join("-") ?? ""}`;
}

export function parsePcCode(input: string): Buffer {
  const code = input.toUpperCase().replace(CODE_SEPARATORS, "").replace(/^PC/, "");
  if (!/^[A-Z2-7]{16}$/.test(code)) {
    throw new LicenseError("That isn't a Soundi PC code (PC-XXXX-XXXX-XXXX-XXXX).");
  }
  return decodeBase32(code);
}

function makePublicKey(raw: Buffer) {
  return createPublicKey({ key: Buffer.concat([SPKI_PREFIX, raw]), format: "der", type: "spki" });
}

const desktopPublicKey = makePublicKey(Buffer.from(SOUNDI_PUBLIC_KEY, "hex"));

export function verifyLicenseEmail(license: VerifiedLicense, buyerEmail: string) {
  if (normalizeLicenseEmail(buyerEmail) !== license.email) {
    throw new LicenseError("This key belongs to another email. Type the email you used to buy it.");
  }
}

function verifyVersion3(input: string, publicKey: typeof desktopPublicKey): VerifiedLicense {
  if (Array.from(input).length > 600) throw new LicenseError(BAD_KEY);
  const code = input.toUpperCase().replace(CODE_SEPARATORS, "").replace(/^SOUNDI/, "");
  if (!/^[A-Z2-7]{100,400}$/.test(code) || ![0, 2, 4, 5, 7].includes(code.length % 8)) {
    throw new LicenseError(BAD_KEY);
  }

  const blob = decodeBase32(code);
  if (blob.length < SIGNATURE_LENGTH + HEADER_LENGTH + PC_LENGTH) throw new LicenseError(BAD_KEY);
  const payload = blob.subarray(0, -SIGNATURE_LENGTH);
  if (!verify(null, payload, publicKey, blob.subarray(-SIGNATURE_LENGTH))) {
    throw new LicenseError("This key isn't valid. Check you copied all of it.");
  }
  if (payload[0] !== 3) throw new LicenseError("This key is for another version of Soundi.");
  const separator = payload.indexOf(0, HEADER_LENGTH);
  if (separator < 0) throw new LicenseError(BAD_KEY);

  const email = payload.subarray(HEADER_LENGTH, separator).toString("utf8");
  const name = payload.subarray(separator + 1).toString("utf8") || email;
  return {
    key: formatKey(blob),
    serial: payload.subarray(3, HEADER_LENGTH).toString("hex"),
    issuedAt: new Date(EPOCH + payload.readUInt16BE(1) * DAY_MS),
    email,
    name,
  };
}

export function verifyLicense(input: string, email?: string): VerifiedLicense {
  const license = verifyVersion3(input, desktopPublicKey);
  if (email !== undefined) verifyLicenseEmail(license, email);
  return license;
}

export function createLicenseSigner(seed: string, expectedPublicKey = SOUNDI_PUBLIC_KEY) {
  if (!/^[0-9a-f]{64}$/i.test(seed)) {
    throw new Error("SOUNDI_SIGNING_KEY must be a 32-byte hexadecimal Ed25519 seed.");
  }
  const privateKey = createPrivateKey({
    key: Buffer.concat([PKCS8_PREFIX, Buffer.from(seed, "hex")]),
    format: "der",
    type: "pkcs8",
  });
  const publicKey = createPublicKey(privateKey);
  const publicKeyHex = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
  if (publicKeyHex !== expectedPublicKey) {
    throw new Error("SOUNDI_SIGNING_KEY does not match the Soundi desktop public key.");
  }

  return {
    issue(buyer: Buyer, now = new Date()): VerifiedLicense {
      const { name, email } = normalizeLicenseBuyer(buyer);
      const issueDay = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
      const days = (issueDay - EPOCH) / DAY_MS;
      if (!Number.isInteger(days) || days < 0 || days > 65_535) {
        throw new Error("The license issue date is outside the supported range.");
      }

      const header = Buffer.alloc(HEADER_LENGTH);
      header[0] = 3;
      header.writeUInt16BE(days, 1);
      const serial = randomBytes(6);
      serial.copy(header, 3);
      const payload = Buffer.concat([
        header,
        Buffer.from(email, "utf8"),
        Buffer.from([0]),
        Buffer.from(name, "utf8").subarray(0, NAME_LENGTH),
      ]);
      const key = formatKey(Buffer.concat([payload, sign(null, payload, privateKey)]));
      return { key, serial: serial.toString("hex"), issuedAt: new Date(issueDay), name, email };
    },
    signActivation(serial: string, pc: Buffer): string {
      if (!/^[0-9a-f]{12}$/.test(serial) || pc.length !== PC_LENGTH) {
        throw new Error("Invalid activation data.");
      }
      const message = Buffer.concat([Buffer.from("soundi-activation:"), Buffer.from(serial, "hex"), pc]);
      return sign(null, message, privateKey).toString("hex");
    },
    verify(input: string, email: string): VerifiedLicense {
      const license = verifyVersion3(input, publicKey);
      verifyLicenseEmail(license, email);
      return license;
    },
  };
}

let signer: ReturnType<typeof createLicenseSigner> | undefined;

export function getLicenseSigner() {
  if (!signer) signer = createLicenseSigner(process.env.SOUNDI_SIGNING_KEY ?? "");
  return signer;
}

export function issueLicense(buyer: Buyer): VerifiedLicense {
  return getLicenseSigner().issue(buyer);
}
