import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  contactSchema,
  generalSchema,
  heroSchema,
  paymentsSchema,
} from './content';
import { defaultContact, defaultGeneral, defaultHero } from '../content-defaults';

describe('content schemas', () => {
  it('accepts the shipped defaults', () => {
    for (const locale of ['ar', 'fr', 'en'] as const) {
      assert.equal(heroSchema.safeParse(defaultHero[locale]).success, true, `hero ${locale}`);
      assert.equal(contactSchema.safeParse(defaultContact[locale]).success, true, `contact ${locale}`);
    }
    assert.equal(generalSchema.safeParse(defaultGeneral).success, true);
  });

  it('requires a hero title and calls to action', () => {
    const result = heroSchema.safeParse({ ...defaultHero.ar, title: '', primaryCta: '' });
    assert.equal(result.success, false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'));
      assert.ok(paths.includes('title'));
      assert.ok(paths.includes('primaryCta'));
    }
  });

  it('rejects an invalid contact email', () => {
    assert.equal(contactSchema.safeParse({ ...defaultContact.ar, email: 'not-an-email' }).success, false);
    assert.equal(contactSchema.safeParse({ ...defaultContact.ar, email: '' }).success, true);
  });

  it('coerces numeric settings from form strings', () => {
    const parsed = generalSchema.safeParse({
      ...defaultGeneral,
      freeDeliveryThreshold: '5000',
      lowStockThreshold: '3',
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.freeDeliveryThreshold, 5000);
      assert.equal(parsed.data.lowStockThreshold, 3);
    }
  });

  it('requires currency symbols', () => {
    const result = generalSchema.safeParse({
      ...defaultGeneral,
      currency: { code: 'DZD', symbolAr: '', symbolLatin: 'DZD' },
    });
    assert.equal(result.success, false);
  });

  it('validates payment instructions structure', () => {
    const payload = {
      cod: { enabled: true, instructions: 'الدفع عند الاستلام' },
      bankTransfer: { enabled: false, instructions: '' },
      postalTransfer: { enabled: false, instructions: '' },
    };
    assert.equal(paymentsSchema.safeParse(payload).success, true);
    assert.equal(paymentsSchema.safeParse({ ...payload, cod: { enabled: 'yes' } }).success, false);
  });
});
