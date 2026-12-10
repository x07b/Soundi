import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createLicenseSigner, issueLicense, normalizeLicenseEmail, parsePcCode, verifyLicense } from "../lib/license";

const root = resolve(process.env.SOUNDI_DESKTOP_PATH || fileURLToPath(new URL("../../", import.meta.url)));
const missingDesktop = existsSync(resolve(root, "tools/soundi_keygen.py"))
  ? false : "Soundi desktop source is unavailable.";
const pair = generateKeyPairSync("ed25519");
const seed = pair.privateKey.export({ format: "der", type: "pkcs8" }).subarray(-32).toString("hex");
const publicKey = pair.publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
const signer = createLicenseSigner(seed, publicKey);
const buyer = { name: "Buyer Name", email: "buyer@example.com" };
const issuedAt = new Date("2026-08-12T20:30:00Z");
const pc = "PC-AEBA-GBAF-AYDQ-QCIK";

function python(args: string[]) {
  const env: NodeJS.ProcessEnv = { ...process.env, PYTHONIOENCODING: "utf-8" };
  delete env.SOUNDI_SIGNING_KEY;
  const result = spawnSync(process.env.PYTHON ?? "python", args, { cwd: root, encoding: "utf8", env });
  assert.ifError(result.error);
  assert.equal(result.status, 0, "The desktop Python verifier failed.");
  return result.stdout;
}

test("version 3 licenses bind the email and UTC issue day and accept app-formatted input", () => {
  const issue = signer.issue({ name: " Buyer Name ", email: " BUYER@EXAMPLE.COM " }, issuedAt);
  const parsed = signer.verify(issue.key.slice(7).replaceAll("-", "").toLowerCase(), buyer.email);
  assert.match(issue.serial, /^[0-9a-f]{12}$/);
  assert.equal(parsed.serial, issue.serial);
  assert.equal(parsed.email, buyer.email);
  assert.equal(parsed.name, buyer.name);
  assert.equal(parsed.issuedAt.toISOString(), "2026-08-12T00:00:00.000Z");
  assert.ok(parsed.key === issue.key);
  assert.ok(/^SOUNDI-(?:[A-Z2-7]{5}-)*[A-Z2-7]{1,5}$/.test(issue.key));
  assert.throws(() => signer.verify(issue.key, "another@example.com"), /belongs to another email/);
  assert.throws(() => verifyLicense(issue.key, buyer.email), /isn't valid/);
  assert.throws(() => createLicenseSigner(seed), /does not match/);
  assert.throws(() => createLicenseSigner("not-hex"), /32-byte hexadecimal/);
  assert.throws(() => normalizeLicenseEmail(`${"é".repeat(27)}@example.com`), /Type the email/);
});

test("the desktop keygen check and activation verifier accept a website key and token", { skip: missingDesktop }, () => {
  const longName = `${"A".repeat(47)}é`;
  const issue = signer.issue({ ...buyer, name: longName }, issuedAt);
  const code = parsePcCode(pc);
  assert.equal(code.toString("hex"), "0102030405060708090a");
  assert.throws(() => parsePcCode("PC-abcd"), /Soundi PC code/);
  assert.equal(signer.verify(issue.key, buyer.email).name, `${"A".repeat(47)}\uFFFD`);

  const activation = signer.signActivation(issue.serial, code);
  const script = `
import runpy
import sys
from vmixer.features import license

public_key, key, email, pc, activation = sys.argv[1:]
license.PUBLIC_KEY = bytes.fromhex(public_key)
sys.argv = ["tools/soundi_keygen.py", "check", key, email]
runpy.run_path(sys.argv[0], run_name="__main__")
info = license.parse(key, email=email)
assert license.check_activation(info, activation, pc=license.parse_pc_code(pc))
assert not license.check_activation(info, activation, pc=b"\\0" * 10)
`;
  const checked = python(["-c", script, publicKey, issue.key, buyer.email, pc, activation]);
  assert.ok(checked.includes(`'serial': '${issue.serial}'`));
  assert.ok(checked.includes("'version': 3"));
  assert.ok(checked.includes(`${"A".repeat(47)}\uFFFD`));
});

test("a configured release signer passes the unmodified desktop CLI", {
  skip: missingDesktop || !process.env.SOUNDI_SIGNING_KEY,
}, () => {
  const issue = issueLicense(buyer);
  const checked = python(["tools/soundi_keygen.py", "check", issue.key, buyer.email]);
  assert.ok(checked.includes(`'serial': '${issue.serial}'`));
  assert.ok(checked.includes("'version': 3"));
});
