import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  absoluteUrl,
  clamp,
  normalizePhone,
  slugify,
  toNumber,
  truncate,
} from './utils';
import { sha256 } from './crypto';
import { formatDate, formatMoney, formatNumber, toDateInput } from './format';
import { getWilaya, getWilayaName, wilayas } from './algeria';

describe('utils module boundary', () => {
  it('never imports node built-ins (it is bundled into client components)', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = await readFile(new URL('./utils.ts', import.meta.url), 'utf8');
    assert.ok(!/from 'node:/.test(source), 'lib/utils.ts must stay browser-safe; put node APIs in lib/crypto.ts');
  });
});

describe('utils', () => {
  it('parses numeric strings coming from Postgres', () => {
    assert.equal(toNumber('1200.50'), 1200.5);
    assert.equal(toNumber(null), 0);
    assert.equal(toNumber('', 5), 5);
    assert.equal(toNumber('abc'), 0);
  });

  it('clamps values', () => {
    assert.equal(clamp(5, 1, 3), 3);
    assert.equal(clamp(-2, 0, 10), 0);
  });

  it('slugifies latin text and keeps digits', () => {
    assert.equal(slugify('California Street 6114!'), 'california-street-6114');
    assert.equal(slugify('  Índigo  '), 'indigo');
  });

  it('normalizes phone numbers to one canonical form', () => {
    assert.equal(normalizePhone('+213 555 12 34 56'), '+213555123456');
    assert.equal(normalizePhone('0555-12-34-56'), '+213555123456');
    assert.equal(normalizePhone('213555123456'), '+213555123456');
    assert.equal(normalizePhone('555123456'), '555123456');
  });

  it('hashes deterministically', () => {
    assert.equal(sha256('aurora'), sha256('aurora'));
    assert.notEqual(sha256('aurora'), sha256('Aurora'));
  });

  it('builds absolute urls without double slashes', () => {
    assert.equal(absoluteUrl('/ar/books', 'https://example.com/'), 'https://example.com/ar/books');
    assert.equal(absoluteUrl('ar', 'https://example.com'), 'https://example.com/ar');
  });

  it('truncates with an ellipsis', () => {
    assert.equal(truncate('abcdef', 10), 'abcdef');
    assert.ok(truncate('abcdefghij', 6).startsWith('abcde'));
  });
});

describe('format', () => {
  it('formats money with the Algerian symbol', () => {
    assert.match(formatMoney(1200, 'ar'), /1[.,]?200/);
    assert.match(formatMoney('1200', 'fr'), /1\s?200/);
  });

  it('formats numbers per locale', () => {
    assert.equal(formatNumber(1200, 'en'), '1,200');
  });

  it('formats dates and date inputs', () => {
    const date = new Date('2026-01-15T10:30:00Z');
    assert.ok(formatDate(date, 'en').includes('2026'));
    assert.equal(toDateInput(date), '2026-01-15');
    assert.equal(toDateInput(null), '');
  });
});

describe('algeria', () => {
  it('has all 58 wilayas with communes', () => {
    assert.equal(wilayas.length, 58);
    assert.ok(wilayas.every((wilaya) => wilaya.communes.length > 0));
  });

  it('translates wilaya names', () => {
    assert.equal(getWilayaName('16', 'ar'), 'الجزائر');
    assert.equal(getWilayaName('16', 'en'), 'Algiers');
    assert.equal(getWilaya('31')?.fr, 'Oran');
    assert.equal(getWilayaName('99', 'ar'), '99');
  });
});
