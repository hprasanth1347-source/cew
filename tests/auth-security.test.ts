import { describe, it } from "node:test";
import assert from "node:assert";
import {
  validatePasswordStrength,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
} from "../lib/auth";
import {
  generateTotpSecret,
  computeTotpCode,
  verifyTotpCode,
  generateRecoveryCodes,
  hashRecoveryCode,
  verifyAndConsumeRecoveryCode,
} from "../lib/totp";

describe("Authentication & Session Security Tests", () => {
  it("Enforces strict password strength policy", () => {
    // Too short
    assert.strictEqual(validatePasswordStrength("Aa1!").valid, false);
    // Missing uppercase
    assert.strictEqual(validatePasswordStrength("secret123!").valid, false);
    // Missing lowercase
    assert.strictEqual(validatePasswordStrength("SECRET123!").valid, false);
    // Missing number
    assert.strictEqual(validatePasswordStrength("SecretPassword!").valid, false);
    // Missing special character
    assert.strictEqual(validatePasswordStrength("SecretPassword123").valid, false);
    // Valid password
    assert.strictEqual(validatePasswordStrength("LuxuryStreetwear2026!").valid, true);
  });

  it("Hashes and verifies passwords securely using bcrypt", async () => {
    const rawPassword = "StrongPassword@2026!";
    const hash = await hashPassword(rawPassword);

    assert.notStrictEqual(hash, rawPassword);
    assert.strictEqual(hash.startsWith("$2"), true);

    const match = await verifyPassword(rawPassword, hash);
    assert.strictEqual(match, true);

    const wrongMatch = await verifyPassword("WrongPassword123!", hash);
    assert.strictEqual(wrongMatch, false);
  });

  it("Signs and verifies JWT with token version and expiration", () => {
    const userPayload = {
      id: "usr_test123",
      email: "test@sidzil.com",
      name: "Arjun Rao",
      role: "CUSTOMER",
      tokenVersion: 1,
    };

    const token = signToken(userPayload);
    assert.ok(token);

    const decoded = verifyToken(token);
    assert.ok(decoded);
    assert.strictEqual(decoded.id, userPayload.id);
    assert.strictEqual(decoded.email, userPayload.email);
    assert.strictEqual(decoded.role, userPayload.role);
    assert.strictEqual(decoded.tokenVersion, 1);

    // Tampered token fails verification
    const tampered = token.slice(0, -5) + "abcde";
    assert.strictEqual(verifyToken(tampered), null);
  });

  it("RFC 6238 TOTP generates and verifies time-based one-time passwords", () => {
    const secret = generateTotpSecret();
    assert.ok(secret);
    assert.strictEqual(secret.length >= 16, true);

    // Compute code for current epoch
    const now = Math.floor(Date.now() / 1000);
    const code = computeTotpCode(secret, now);
    assert.strictEqual(code.length, 6);

    // Verify code
    const isValid = verifyTotpCode(secret, code);
    assert.strictEqual(isValid, true);

    // Invalid code fails
    const isInvalid = verifyTotpCode(secret, "000000");
    assert.strictEqual(isInvalid, false);
  });

  it("Recovery codes are single-use and consumed upon verification", () => {
    const plaintextCodes = generateRecoveryCodes(5);
    assert.strictEqual(plaintextCodes.length, 5);

    const hashedCodes = plaintextCodes.map((c) => hashRecoveryCode(c));
    const hashedCodesJson = JSON.stringify(hashedCodes);

    const codeToUse = plaintextCodes[0];
    const result = verifyAndConsumeRecoveryCode(codeToUse, hashedCodesJson);
    assert.strictEqual(result.valid, true);

    // Remaining codes should be 4
    const remaining: string[] = JSON.parse(result.remainingCodesJson);
    assert.strictEqual(remaining.length, 4);

    // Replay attack: Re-using the consumed recovery code must fail
    const replayResult = verifyAndConsumeRecoveryCode(codeToUse, result.remainingCodesJson);
    assert.strictEqual(replayResult.valid, false);
  });
});
