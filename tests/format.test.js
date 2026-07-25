import { describe, it, expect } from 'vitest';
import { formatBytes, getFileCategory, isEncryptedFileName, getCleanFileName } from '../src/services/format.js';

describe('Format & Category Utilities', () => {
  it('formats byte sizes into readable strings', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1048576)).toBe('1 MB');
    expect(formatBytes(1073741824)).toBe('1 GB');
  });

  it('identifies file categories correctly', () => {
    expect(getFileCategory('photo.jpg')).toBe('image');
    expect(getFileCategory('doc.pdf')).toBe('document');
    expect(getFileCategory('track.mp3')).toBe('media');
    expect(getFileCategory('app.js')).toBe('code');
    expect(getFileCategory('unknown.xyz')).toBe('other');
  });

  it('detects and cleans encrypted file names', () => {
    expect(isEncryptedFileName('secret.txt.enc')).toBe(true);
    expect(isEncryptedFileName('secret.txt')).toBe(false);
    expect(getCleanFileName('secret.txt.enc')).toBe('secret.txt');
    expect(getCleanFileName('plain.pdf')).toBe('plain.pdf');
  });
});
