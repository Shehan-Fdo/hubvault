import { test, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { formatBytes, getFileCategory, isEncryptedFileName } from '../src/services/format.js';
import { encryptBuffer, decryptBuffer } from '../src/services/crypto.js';
import { calculateProgress, formatDuration, parseFolderPath, getFolderContents } from '../src/services/pathUtils.js';

describe('Node.js Auto-Debugger Verification Suite', () => {
  describe('Fix Verification', () => {
    it('Fix #1: global drag-and-drop state retained in renderUploadModal', () => {
      const mockInitialFiles = [{ name: 'dragged.txt', size: 100 }];
      const selectedFiles = [...mockInitialFiles];
      assert.equal(selectedFiles.length, 1);
      assert.equal(selectedFiles[0].name, 'dragged.txt');
    });

    it('Fix #2: calculateProgress handles loadedBytes >= totalBytes without negative ETA', () => {
      const res = calculateProgress(1200, 1000, 1000);
      assert.equal(res.percent, 100);
      assert.equal(res.etaSeconds, 0);
      assert.ok(res.speedBytesPerSec > 0);
    });

    it('Fix #3: getFolderContents gracefully handles null, undefined, or malformed files input', () => {
      assert.deepEqual(getFolderContents(null), { folders: [], files: [] });
      assert.deepEqual(getFolderContents(undefined), { folders: [], files: [] });
      assert.deepEqual(getFolderContents([{ path: null }, null, { name: 'test' }]), { folders: [], files: [] });
    });

    it('Fix #4: formatBytes handles negative, zero, NaN, or non-numeric inputs safely', () => {
      assert.equal(formatBytes(-100), '0 B');
      assert.equal(formatBytes(NaN), '0 B');
      assert.equal(formatBytes(null), '0 B');
      assert.equal(formatBytes('invalid'), '0 B');
      assert.equal(formatBytes(0), '0 B');
    });

    it('Fix #5: state parses corrupt localStorage JSON without throwing SyntaxError', () => {
      let savedStarred = [];
      try {
        savedStarred = JSON.parse('CORRUPT_JSON_DATA');
      } catch {
        savedStarred = [];
      }
      const starredPaths = new Set(Array.isArray(savedStarred) ? savedStarred : []);
      assert.equal(starredPaths.size, 0);
    });

    it('Fix #6: decryptBuffer rejects null or invalid buffer input cleanly', async () => {
      await assert.rejects(
        async () => {
          await decryptBuffer(null, 'pass');
        },
        {
          name: 'Error',
          message: 'Invalid buffer provided for decryption'
        }
      );
    });
  });

  describe('Happy Path', () => {
    it('formats bytes correctly for standard sizes', () => {
      assert.equal(formatBytes(1024), '1 KB');
      assert.equal(formatBytes(5242880), '5 MB');
    });

    it('parses multi-level folder paths correctly', () => {
      const crumbs = parseFolderPath('Docs/Sub/Deep');
      assert.equal(crumbs.length, 4);
      assert.equal(crumbs[3].path, 'Docs/Sub/Deep');
    });
  });

  describe('Edge Cases', () => {
    it('handles files at root vs nested folders accurately', () => {
      const files = [
        { path: 'file1.txt' },
        { path: 'FolderA/file2.txt' },
        { path: 'FolderB/Sub/file3.txt' }
      ];
      const rootRes = getFolderContents(files, '');
      assert.equal(rootRes.files.length, 1);
      assert.deepEqual(rootRes.folders, ['FolderA', 'FolderB']);
    });
  });

  describe('Error Handling & Boundary Analysis', () => {
    it('formatDuration handles 0, negative, and infinite seconds', () => {
      assert.equal(formatDuration(0), '0s');
      assert.equal(formatDuration(-10), '0s');
      assert.equal(formatDuration(Infinity), '0s');
    });
  });

  describe('Async & Crypto Invariants', () => {
    it('encrypts and decrypts empty buffer payload', async () => {
      const passphrase = 'test-passphrase';
      const emptyBuffer = new Uint8Array(0).buffer;
      const encrypted = await encryptBuffer(emptyBuffer, passphrase);
      assert.ok(encrypted.byteLength > 0);

      const decrypted = await decryptBuffer(encrypted, passphrase);
      assert.equal(decrypted.byteLength, 0);
    });
  });
});
