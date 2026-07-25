import test from 'node:test';
import assert from 'node:assert';
import { encryptBuffer, decryptBuffer, deriveKey } from '../src/services/crypto.js';
import { formatBytes, getFileCategory, isEncryptedFileName, getCleanFileName } from '../src/services/format.js';

test('formatBytes helper', () => {
  assert.strictEqual(formatBytes(0), '0 B');
  assert.strictEqual(formatBytes(1024), '1 KB');
  assert.strictEqual(formatBytes(1048576), '1 MB');
});

test('getFileCategory helper', () => {
  assert.strictEqual(getFileCategory('photo.png'), 'image');
  assert.strictEqual(getFileCategory('file.pdf'), 'document');
  assert.strictEqual(getFileCategory('music.mp3'), 'media');
  assert.strictEqual(getFileCategory('script.js'), 'code');
  assert.strictEqual(getFileCategory('blob.xyz'), 'other');
});

test('encrypted filename helper', () => {
  assert.strictEqual(isEncryptedFileName('secret.txt.enc'), true);
  assert.strictEqual(isEncryptedFileName('plain.txt'), false);
  assert.strictEqual(getCleanFileName('secret.txt.enc'), 'secret.txt');
});

test('Web Crypto AES-256-GCM encryption & decryption', async () => {
  const passphrase = 'MyMasterSecretKey99!';
  const text = 'Hugging Face Private Vault Test Data';
  const encoder = new TextEncoder();
  const buffer = encoder.encode(text).buffer;

  const encrypted = await encryptBuffer(buffer, passphrase);
  assert.ok(encrypted.byteLength > buffer.byteLength);

  const decrypted = await decryptBuffer(encrypted, passphrase);
  const decoder = new TextDecoder();
  assert.strictEqual(decoder.decode(decrypted), text);
});
