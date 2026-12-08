import crypto from 'node:crypto';
import type { EncryptedEnvelope, WrappedKey } from '../types/index.js';

export const KDF_ITERATIONS = 600_000;
export const KEY_LENGTH = 32; // 256-bit
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12; // 96-bit GCM nonce

/**
 * Derives a 256-bit key from a password or recovery key using PBKDF2-HMAC-SHA512.
 */
export function deriveKey(
  secret: string,
  salt: Buffer,
  iterations: number = KDF_ITERATIONS
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(secret, salt, iterations, KEY_LENGTH, 'sha512', (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey);
    });
  });
}

/**
 * Generates a cryptographically random 256-bit Data Encryption Key (DEK).
 */
export function generateDEK(): Buffer {
  return crypto.randomBytes(KEY_LENGTH);
}

/**
 * Generates a human-readable recovery key (24 hex chars grouped as DM-XXXX-...).
 */
export function generateRecoveryKey(): string {
  const raw = crypto.randomBytes(12).toString('hex').toUpperCase();
  const groups = raw.match(/.{1,4}/g) ?? [raw];
  return `DM-${groups.join('-')}`;
}

/**
 * Encrypts a raw Buffer using AES-256-GCM with a fresh random 12-byte IV.
 */
export function encryptBuffer(
  plaintext: Buffer,
  key: Buffer
): { salt: Buffer; iv: Buffer; authTag: Buffer; ciphertext: Buffer } {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { salt, iv, authTag, ciphertext };
}

/**
 * Decrypts a Buffer encrypted with AES-256-GCM and verifies its authentication tag.
 */
export function decryptBuffer(
  iv: Buffer,
  authTag: Buffer,
  ciphertext: Buffer,
  key: Buffer
): Buffer {
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Encrypts any JSON-serializable value into an EncryptedEnvelope.
 */
export function encryptJson<T>(data: T, key: Buffer): EncryptedEnvelope {
  const plaintext = Buffer.from(JSON.stringify(data), 'utf8');
  const { salt, iv, authTag, ciphertext } = encryptBuffer(plaintext, key);
  scrubBuffer(plaintext);
  return {
    v: 1,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

/**
 * Decrypts an EncryptedEnvelope back into its parsed JSON value.
 */
export function decryptJson<T>(envelope: EncryptedEnvelope, key: Buffer): T {
  const iv = Buffer.from(envelope.iv, 'base64');
  const authTag = Buffer.from(envelope.authTag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  const plaintext = decryptBuffer(iv, authTag, ciphertext, key);
  try {
    return JSON.parse(plaintext.toString('utf8')) as T;
  } finally {
    scrubBuffer(plaintext);
  }
}

/**
 * Wraps (encrypts) the DEK using a secret (password or recovery key).
 */
export async function wrapDEK(
  dek: Buffer,
  secret: string,
  iterations: number = KDF_ITERATIONS
): Promise<WrappedKey> {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const kek = await deriveKey(secret, salt, iterations);
  try {
    const { iv, authTag, ciphertext } = encryptBuffer(dek, kek);
    return {
      kdf: 'pbkdf2-sha512',
      iterations,
      salt: salt.toString('base64'),
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    };
  } finally {
    scrubBuffer(kek);
  }
}

/**
 * Unwraps (decrypts) the DEK using the user's password or recovery key.
 */
export async function unwrapDEK(wrapped: WrappedKey, secret: string): Promise<Buffer> {
  const salt = Buffer.from(wrapped.salt, 'base64');
  const kek = await deriveKey(secret, salt, wrapped.iterations);
  try {
    const iv = Buffer.from(wrapped.iv, 'base64');
    const authTag = Buffer.from(wrapped.authTag, 'base64');
    const ciphertext = Buffer.from(wrapped.ciphertext, 'base64');
    return decryptBuffer(iv, authTag, ciphertext, kek);
  } finally {
    scrubBuffer(kek);
  }
}

/**
 * Zeroes out sensitive key material in memory.
 */
export function scrubBuffer(buf: Buffer | null | undefined): void {
  if (buf && Buffer.isBuffer(buf)) {
    buf.fill(0);
  }
}
