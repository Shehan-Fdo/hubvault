import test from 'node:test';
import assert from 'node:assert';
import { calculateProgress, parseFolderPath, getFolderContents } from '../src/services/pathUtils.js';

test('calculateProgress speed and ETA helper', () => {
  const result = calculateProgress(500, 1000, 2000); // 500 bytes loaded, 1000 total, 2000ms elapsed
  assert.strictEqual(result.percent, 50);
  assert.strictEqual(result.speedBytesPerSec, 250);
  assert.strictEqual(result.etaSeconds, 2);
});

test('parseFolderPath breadcrumb breakdown', () => {
  const breadcrumbs = parseFolderPath('Documents/Work/2026');
  assert.deepStrictEqual(breadcrumbs, [
    { name: 'Home', path: '' },
    { name: 'Documents', path: 'Documents' },
    { name: 'Work', path: 'Documents/Work' },
    { name: '2026', path: 'Documents/Work/2026' }
  ]);
});

test('getFolderContents separates subfolders and files', () => {
  const files = [
    { path: 'file1.txt', name: 'file1.txt' },
    { path: 'Docs/file2.txt', name: 'file2.txt' },
    { path: 'Docs/Projects/spec.pdf', name: 'spec.pdf' },
    { path: 'Images/photo.png', name: 'photo.png' }
  ];

  const contents = getFolderContents(files, '');
  assert.strictEqual(contents.folders.length, 2); // 'Docs' and 'Images'
  assert.ok(contents.folders.includes('Docs'));
  assert.ok(contents.folders.includes('Images'));
  assert.strictEqual(contents.files.length, 1); // 'file1.txt'

  const subContents = getFolderContents(files, 'Docs');
  assert.strictEqual(subContents.folders.length, 1); // 'Projects'
  assert.strictEqual(subContents.files.length, 1); // 'file2.txt'
});
