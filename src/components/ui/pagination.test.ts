import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pageWindow } from './pagination';

describe('pageWindow', () => {
  it('lists every page when they all fit', () => {
    assert.deepEqual(pageWindow(2, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(pageWindow(1, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it('keeps a bounded window in the middle of a long result set', () => {
    const pages = pageWindow(50, 200);
    assert.equal(pages.length, 7);
    assert.deepEqual(pages, [1, 'gap-start', 49, 50, 51, 'gap-end', 200]);
  });

  it('never duplicates the first or last page', () => {
    assert.deepEqual(pageWindow(1, 100), [1, 2, 'gap-end', 100]);
    assert.deepEqual(pageWindow(100, 100), [1, 'gap-start', 99, 100]);
  });
});
