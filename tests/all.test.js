import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatBytes, getFileCategory, isEncryptedFileName } from '../src/services/format.js';
import { encryptBuffer, decryptBuffer, PBKDF2_ITERATIONS } from '../src/services/crypto.js';
import { calculateProgress, formatDuration, parseFolderPath, getFolderContents } from '../src/services/pathUtils.js';


test('formatBytes helper', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1048576), '1 MB');
  assert.equal(formatBytes(1073741824), '1 GB');
});

test('getFileCategory helper', () => {
  assert.equal(getFileCategory('photo.png'), 'image');
  assert.equal(getFileCategory('doc.pdf'), 'document');
  assert.equal(getFileCategory('archive.zip'), 'document');
  assert.equal(getFileCategory('archive.rar'), 'document');
  assert.equal(getFileCategory('archive.xz'), 'document');
  assert.equal(getFileCategory('song.mp3'), 'media');
  assert.equal(getFileCategory('script.js'), 'code');
  assert.equal(getFileCategory('unknown.xyz'), 'other');
});

test('encrypted filename helper', () => {
  assert.equal(isEncryptedFileName('data.txt.enc'), true);
  assert.equal(isEncryptedFileName('data.txt'), false);
});

test('Web Crypto AES-256-GCM encryption & decryption', async () => {
  assert.equal(PBKDF2_ITERATIONS, 210000);
  const passphrase = 'test-secret-key';
  const originalText = 'Hello Antigravity Zero-Knowledge Vault!';
  const encoder = new TextEncoder();
  const inputBuffer = encoder.encode(originalText).buffer;

  const encryptedBuffer = await encryptBuffer(inputBuffer, passphrase);
  assert.notEqual(encryptedBuffer.byteLength, 0);

  const decryptedBuffer = await decryptBuffer(encryptedBuffer, passphrase);
  const decoder = new TextDecoder();
  const decryptedText = decoder.decode(decryptedBuffer);

  assert.equal(decryptedText, originalText);
});


test('calculateProgress speed and ETA helper', () => {
  const res = calculateProgress(500, 1000, 1000);
  assert.equal(res.percent, 50);
  assert.equal(res.speedBytesPerSec, 500);
  assert.equal(res.etaSeconds, 1);
});

test('formatDuration ETA helper', () => {
  assert.equal(formatDuration(45), '45s');
  assert.equal(formatDuration(65), '1m 5s');
  assert.equal(formatDuration(301), '5m 1s');
  assert.equal(formatDuration(3665), '1h 1m');
  assert.equal(formatDuration(0), '0s');
});

test('parseFolderPath breadcrumb breakdown', () => {
  const crumbs = parseFolderPath('Documents/Work/Projects');
  assert.equal(crumbs.length, 4);
  assert.equal(crumbs[0].name, 'Home');
  assert.equal(crumbs[1].name, 'Documents');
  assert.equal(crumbs[2].name, 'Work');
  assert.equal(crumbs[3].name, 'Projects');
  assert.equal(crumbs[3].path, 'Documents/Work/Projects');
});

test('getFolderContents separates subfolders and files', () => {
  const files = [
    { path: 'Documents/file1.txt' },
    { path: 'Documents/file2.pdf' },
    { path: 'Documents/SubFolder/file3.png' }
  ];

  const contents = getFolderContents(files, 'Documents');
  assert.deepEqual(contents.folders, ['SubFolder']);
  assert.equal(contents.files.length, 2);
});
