import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { activateLicense, type ActivationRepository } from "../lib/activation";
import { createLicenseSigner, type VerifiedLicense } from "../lib/license";

class MemoryLicenses implements ActivationRepository {
  records = new Map<string, { key: string; revoked: boolean; pc: string | null }>();

  async find(serial: string) {
    const saved = this.records.get(serial);
    return saved ? { ...saved } : null;
  }

  async enroll({ serial, key }: VerifiedLicense) {
    if (!this.records.has(serial)) this.records.set(serial, { key, revoked: false, pc: null });
  }

  async bind({ serial, key }: VerifiedLicense, pc: string) {
    const saved = this.records.get(serial);
    if (!saved || saved.key !== key || saved.revoked || saved.pc !== null) return false;
    saved.pc = pc;
    return true;
  }
}

const pair = generateKeyPairSync("ed25519");
const seed = pair.privateKey.export({ format: "der", type: "pkcs8" }).subarray(-32).toString("hex");
const publicKey = pair.publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
const { issue, signActivation } = createLicenseSigner(seed, publicKey);
const buyer = { email: "buyer@example.com", name: "Buyer Name" };
const firstPc = Buffer.alloc(10, 1);
const secondPc = Buffer.alloc(10, 2);

test("a first activation binds a PC, repeats on it, and rejects another until reset", async () => {
  const repository = new MemoryLicenses();
  const license = issue(buyer);
  const first = await activateLicense(license, firstPc, repository, signActivation);
  const repeated = await activateLicense(license, firstPc, repository, signActivation);

  assert.ok(first.activation === repeated.activation);
  assert.match(first.activation, /^[0-9a-f]{128}$/);
  await assert.rejects(activateLicense(license, secondPc, repository, signActivation), {
    message: "This key is already activated on another PC. Contact Soundi support to move it.",
    status: 409,
  });

  await repository.enroll(license);
  const saved = repository.records.get(license.serial)!;
  saved.pc = null;
  const moved = await activateLicense(license, secondPc, repository, signActivation);
  assert.ok(first.activation !== moved.activation);
  saved.revoked = true;
  await assert.rejects(activateLicense(license, secondPc, repository, signActivation), { status: 403 });
});

test("concurrent first activation requests cannot claim two PCs", async () => {
  const repository = new MemoryLicenses();
  const license = issue(buyer);
  const results = await Promise.allSettled([
    activateLicense(license, firstPc, repository, signActivation),
    activateLicense(license, secondPc, repository, signActivation),
  ]);

  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const rejected = results.find((result) => result.status === "rejected");
  assert.equal(rejected?.reason.status, 409);
  assert.equal(repository.records.size, 1);
});
