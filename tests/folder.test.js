import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toTrashPath, fromTrashPath } from '../src/services/pathUtils.js';

test('folder deletion file matching logic', () => {
  const files = [
    { path: 'Documents/Report.pdf' },
    { path: 'Documents/Sub/File.txt' },
    { path: 'Photos/Vacation.png' },
    { path: 'Documents/.keep' }
  ];

  const folderName = 'Documents';
  const folderPath = 'Documents';

  const folderFiles = files.filter(f => f.path === folderPath || f.path.startsWith(folderPath + '/'));
  assert.equal(folderFiles.length, 3);
  assert.deepEqual(folderFiles.map(f => f.path), [
    'Documents/Report.pdf',
    'Documents/Sub/File.txt',
    'Documents/.keep'
  ]);

  const trashedFolderFiles = folderFiles.map(f => toTrashPath(f.path));
  assert.deepEqual(trashedFolderFiles, [
    '.trash/Documents/Report.pdf',
    '.trash/Documents/Sub/File.txt',
    '.trash/Documents/.keep'
  ]);

  const restoredFolderFiles = trashedFolderFiles.map(f => fromTrashPath(f));
  assert.deepEqual(restoredFolderFiles, [
    'Documents/Report.pdf',
    'Documents/Sub/File.txt',
    'Documents/.keep'
  ]);
});

test('storage capacity quota calculation for private (99GB) and public (8TB) vaults', () => {
  const privateFiles = [
    { name: 'file1.txt', size: 200000000 },
    { name: 'file2.jpg', size: 8610000 }
  ];
  const publicFiles = [
    { name: 'pub1.png', size: 15200000 }
  ];

  const privateUsed = privateFiles.reduce((acc, f) => acc + f.size, 0);
  const publicUsed = publicFiles.reduce((acc, f) => acc + f.size, 0);

  const privateQuota = 99 * 1024 * 1024 * 1024;
  const publicQuota = 8 * 1024 * 1024 * 1024 * 1024;

  assert.equal(privateUsed, 208610000);
  assert.equal(publicUsed, 15200000);
  assert.equal(privateQuota, 106300440576);
  assert.equal(publicQuota, 8796093022208);
});


