export const PBKDF2_ITERATIONS = 210000;
const KEY_LENGTH = 256;
const SALT_SIZE = 16;
const IV_SIZE = 12;


export async function deriveKey(passphrase, salt) {
  const encoder = new TextEncoder();
  const passphraseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    passphraseKey,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBuffer(dataBuffer, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  const iv = crypto.getRandomValues(new Uint8Array(IV_SIZE));

  const key = await deriveKey(passphrase, salt);

  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv
    },
    key,
    dataBuffer
  );

  const resultBuffer = new Uint8Array(salt.byteLength + iv.byteLength + ciphertext.byteLength);
  resultBuffer.set(salt, 0);
  resultBuffer.set(iv, salt.byteLength);
  resultBuffer.set(new Uint8Array(ciphertext), salt.byteLength + iv.byteLength);

  return resultBuffer.buffer;
}

export async function decryptBuffer(encryptedBuffer, passphrase) {
  // FIX #7: Explicitly validate buffer input before attempting TypedArray creation
  if (!encryptedBuffer || !(encryptedBuffer instanceof ArrayBuffer || ArrayBuffer.isView(encryptedBuffer))) {
    throw new Error('Invalid buffer provided for decryption');
  }

  const encryptedBytes = new Uint8Array(encryptedBuffer);

  if (encryptedBytes.byteLength < SALT_SIZE + IV_SIZE) {
    throw new Error('Invalid encrypted payload size');
  }

  const salt = encryptedBytes.slice(0, SALT_SIZE);
  const iv = encryptedBytes.slice(SALT_SIZE, SALT_SIZE + IV_SIZE);
  const ciphertext = encryptedBytes.slice(SALT_SIZE + IV_SIZE);

  const key = await deriveKey(passphrase, salt);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv
    },
    key,
    ciphertext
  );

  return decrypted;
}
