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
