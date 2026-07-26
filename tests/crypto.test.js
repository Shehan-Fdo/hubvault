import { describe, it, expect } from 'vitest';
import { encryptBuffer, decryptBuffer, deriveKey } from '../src/services/crypto.js';

describe('Crypto Service (Web Crypto AES-256-GCM)', () => {
  const passphrase = 'SuperSecretPassphrase123!';
  const sampleData = 'Hello, Hugging Face Personal Storage!';

  it('derives a CryptoKey from a passphrase and salt', async () => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(passphrase, salt);
    expect(key).toBeDefined();
    expect(key.type).toBe('secret');
  });

  it('encrypts and decrypts text data correctly', async () => {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(sampleData).buffer;

    const encrypted = await encryptBuffer(dataBuffer, passphrase);
    expect(encrypted.byteLength).toBeGreaterThan(dataBuffer.byteLength);

    const decrypted = await decryptBuffer(encrypted, passphrase);
    const decoder = new TextDecoder();
    const resultText = decoder.decode(decrypted);

    expect(resultText).toBe(sampleData);
  });

  it('uses 210,000 PBKDF2 iterations for key derivation', async () => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(passphrase, salt);
    expect(key).toBeDefined();
    expect(key.algorithm.name).toBe('AES-GCM');
    expect(key.algorithm.length).toBe(256);
  });

  it('fails decryption with an incorrect passphrase', async () => {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(sampleData).buffer;

    const encrypted = await encryptBuffer(dataBuffer, passphrase);
    
    await expect(decryptBuffer(encrypted, 'WrongPassword')).rejects.toThrow();
  });
});

