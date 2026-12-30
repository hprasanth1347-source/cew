import crypto from "crypto";

// RFC 4648 Base32 alphabet
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(base32: string): Buffer {
  const cleanInput = base32.toUpperCase().replace(/=+$/, "").replace(/[\s-]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleanInput.length; i++) {
    const val = BASE32_ALPHABET.indexOf(cleanInput[i]);
    if (val === -1) {
      throw new Error(`Invalid Base32 character: ${cleanInput[i]}`);
    }
    value = (value << 5) | val;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * Generate a cryptographically secure 20-byte Base32 TOTP secret
 */
export function generateTotpSecret(): string {
  const randomBytes = crypto.randomBytes(20);
  return base32Encode(randomBytes);
}

/**
 * Generate standard otpauth URL for Google Authenticator / 1Password / Authy
 */
export function generateTotpUri(
  accountName: string,
  secret: string,
  issuer: string = "SIDZIL"
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedAccount = encodeURIComponent(accountName);
  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Compute RFC 6238 TOTP code for a given timestamp
 */
export function computeTotpCode(secretBase32: string, timeSeconds: number = Math.floor(Date.now() / 1000)): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timeSeconds / 30);

  // 8-byte big-endian counter buffer
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigInt64BE(BigInt(counter));

  const hmac = crypto.createHmac("sha1", key);
  hmac.update(counterBuf);
  const digest = hmac.digest();

  // Dynamic truncation
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, "0");
}

/**
 * Verify TOTP code allowing ±1 period (30s) time drift
 */
export function verifyTotpCode(secretBase32: string, userCode: string): boolean {
  if (!userCode || userCode.trim().length !== 6) return false;
  const sanitizedCode = userCode.trim();

  const nowSeconds = Math.floor(Date.now() / 1000);
  const windows = [-1, 0, 1]; // check previous 30s, current 30s, next 30s

  for (const offset of windows) {
    const expected = computeTotpCode(secretBase32, nowSeconds + offset * 30);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sanitizedCode))) {
      return true;
    }
  }

  return false;
}

/**
 * Generate 8 cryptographically secure recovery codes
 */
export function generateRecoveryCodes(count: number = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    // 10 alphanumeric characters e.g. "A7K2-9X4M"
    const part1 = crypto.randomBytes(3).toString("hex").toUpperCase();
    const part2 = crypto.randomBytes(3).toString("hex").toUpperCase();
    codes.push(`${part1}-${part2}`);
  }
  return codes;
}

/**
 * Hash a recovery code for secure database storage using SHA-256
 */
export function hashRecoveryCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[\s-]/g, "");
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Verify and consume a recovery code from the stored hashed recovery codes array
 */
export function verifyAndConsumeRecoveryCode(
  inputCode: string,
  storedHashedCodesJson: string | null
): { valid: boolean; remainingCodesJson: string } {
  if (!storedHashedCodesJson) {
    return { valid: false, remainingCodesJson: "[]" };
  }

  try {
    const hashedCodes: string[] = JSON.parse(storedHashedCodesJson);
    const inputHash = hashRecoveryCode(inputCode);
    const inputHashBuf = Buffer.from(inputHash, "utf-8");

    let matchedIndex = -1;
    for (let i = 0; i < hashedCodes.length; i++) {
      const storedBuf = Buffer.from(hashedCodes[i], "utf-8");
      if (storedBuf.length === inputHashBuf.length && crypto.timingSafeEqual(storedBuf, inputHashBuf)) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex >= 0) {
      hashedCodes.splice(matchedIndex, 1);
      return { valid: true, remainingCodesJson: JSON.stringify(hashedCodes) };
    }

    return { valid: false, remainingCodesJson: storedHashedCodesJson };
  } catch {
    return { valid: false, remainingCodesJson: "[]" };
  }
}
