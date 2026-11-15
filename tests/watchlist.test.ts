import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WATCHLIST,
  WATCHLIST_STORAGE_KEY,
  getStoredWatchlist,
  saveStoredWatchlist,
  toggleStoredWatchlist,
  isStoredWatchlisted
} from '../src/lib/useWatchlist.ts';

test('watchlist returns default when window or storage is empty', () => {
  assert.deepEqual(DEFAULT_WATCHLIST, ['BTC', 'ETH', 'SOL']);
  assert.equal(getStoredWatchlist().length, 3);
});

test('toggleStoredWatchlist adds and removes symbols correctly', () => {
  const store: Record<string, string> = {};
  (globalThis as any).window = {
    localStorage: {
      getItem: (k: string) => store[k] || null,
      setItem: (k: string, v: string) => { store[k] = v; },
      removeItem: (k: string) => { delete store[k]; }
    },
    dispatchEvent: () => true
  };
  (globalThis as any).CustomEvent = class {
    type: string;
    detail: any;
    constructor(type: string, opts?: any) {
      this.type = type;
      this.detail = opts?.detail;
    }
  };

  try {
    // Start with default
    assert.equal(isStoredWatchlisted('BTC'), true);
    assert.equal(isStoredWatchlisted('AVAX'), false);

    // Add AVAX
    const added = toggleStoredWatchlist('avax');
    assert.ok(added.includes('AVAX'));
    assert.equal(isStoredWatchlisted('AVAX'), true);

    // Remove AVAX
    const removed = toggleStoredWatchlist('AVAX');
    assert.ok(!removed.includes('AVAX'));
    assert.equal(isStoredWatchlisted('AVAX'), false);
  } finally {
    delete (globalThis as any).window;
    delete (globalThis as any).CustomEvent;
  }
});
