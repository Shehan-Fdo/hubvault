import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isTrashPath, toTrashPath, fromTrashPath, filterTrashFiles } from '../src/services/pathUtils.js';

test('isTrashPath detects .trash/ prefix', () => {
  assert.equal(isTrashPath('.trash/documents/doc.pdf.enc'), true);
  assert.equal(isTrashPath('documents/doc.pdf.enc'), false);
});

test('toTrashPath converts standard path to trash path', () => {
  assert.equal(toTrashPath('documents/doc.pdf.enc'), '.trash/documents/doc.pdf.enc');
  assert.equal(toTrashPath('.trash/documents/doc.pdf.enc'), '.trash/documents/doc.pdf.enc');
});

test('fromTrashPath restores original path from trash path', () => {
  assert.equal(fromTrashPath('.trash/documents/doc.pdf.enc'), 'documents/doc.pdf.enc');
  assert.equal(fromTrashPath('documents/doc.pdf.enc'), 'documents/doc.pdf.enc');
});

test('filterTrashFiles separates active files from trashed files', () => {
  const files = [
    { path: 'doc1.txt' },
    { path: '.trash/doc2.txt' },
    { path: 'folder/doc3.pdf' }
  ];

  const active = filterTrashFiles(files, false);
  assert.equal(active.length, 2);
  assert.equal(active[0].path, 'doc1.txt');
  assert.equal(active[1].path, 'folder/doc3.pdf');

  const trashed = filterTrashFiles(files, true);
  assert.equal(trashed.length, 1);
  assert.equal(trashed[0].path, '.trash/doc2.txt');
});
