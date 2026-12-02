import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cartItemSchema,
  createCheckoutSchema,
  createContactSchema,
  createNewsletterSchema,
  createQuoteSchema,
  createReviewSchema,
} from './public';

const BOOK_ID = 'ea93ae0b-3d42-4a51-82f5-bbc22437b821';

const checkout = createCheckoutSchema();
const review = createReviewSchema();
const contact = createContactSchema();
const newsletter = createNewsletterSchema();
const quote = createQuoteSchema();

const validCheckout = {
  fullName: 'أمينة بن علي',
  phone: '0555123456',
  email: 'amina@example.dz',
  wilayaCode: '16',
  commune: 'باب الوادي',
  address: 'شارع 5 جويلية، رقم 12، الطابق الثاني',
  deliveryMethod: 'HOME',
  paymentMethod: 'CASH_ON_DELIVERY',
  items: [{ formatId: BOOK_ID, quantity: 2 }],
  locale: 'ar',
};

describe('checkout validation', () => {
  it('accepts a complete order', () => {
    assert.equal(checkout.safeParse(validCheckout).success, true);
  });

  it('rejects short names, bad phones and empty carts', () => {
    assert.equal(checkout.safeParse({ ...validCheckout, fullName: 'أ' }).success, false);
    assert.equal(checkout.safeParse({ ...validCheckout, phone: '123' }).success, false);
    assert.equal(checkout.safeParse({ ...validCheckout, items: [] }).success, false);
  });

  it('validates the wilaya code format', () => {
    assert.equal(checkout.safeParse({ ...validCheckout, wilayaCode: '1' }).success, false);
    assert.equal(checkout.safeParse({ ...validCheckout, wilayaCode: '31' }).success, true);
  });

  it('validates the delivery and payment methods', () => {
    assert.equal(checkout.safeParse({ ...validCheckout, deliveryMethod: 'PIGEON' }).success, false);
    assert.equal(checkout.safeParse({ ...validCheckout, paymentMethod: 'CRYPTO' }).success, false);
    assert.equal(checkout.safeParse({ ...validCheckout, paymentMethod: 'POSTAL_TRANSFER' }).success, true);
  });

  it('accepts an empty email but not a malformed one', () => {
    assert.equal(checkout.safeParse({ ...validCheckout, email: '' }).success, true);
    assert.equal(checkout.safeParse({ ...validCheckout, email: 'bad@' }).success, false);
  });
});

describe('cart items and quotes', () => {
  it('requires positive integer quantities', () => {
    assert.equal(cartItemSchema.safeParse({ formatId: BOOK_ID, quantity: 0 }).success, false);
    assert.equal(cartItemSchema.safeParse({ formatId: BOOK_ID, quantity: 1.5 }).success, false);
    assert.equal(cartItemSchema.safeParse({ formatId: 'nope', quantity: 1 }).success, false);
    assert.equal(cartItemSchema.safeParse({ formatId: BOOK_ID, quantity: '3' }).success, true);
  });

  it('allows empty quotes for an empty cart', () => {
    assert.equal(quote.safeParse({ items: [], locale: 'ar' }).success, true);
    assert.equal(quote.safeParse({ items: [], locale: 'de' }).success, false);
  });
});

describe('review validation', () => {
  const valid = {
    bookId: BOOK_ID,
    customerName: 'قارئ',
    rating: 5,
    text: 'رواية ممتازة، أسلوب مشوّق ونهاية غير متوقعة.',
    locale: 'ar',
  };

  it('accepts a plain review', () => {
    assert.equal(review.safeParse(valid).success, true);
  });

  it('rejects ratings outside 1..5 and very short texts', () => {
    assert.equal(review.safeParse({ ...valid, rating: 0 }).success, false);
    assert.equal(review.safeParse({ ...valid, rating: 6 }).success, false);
    assert.equal(review.safeParse({ ...valid, text: 'جيد' }).success, false);
  });

  it('keeps the optional order number and phone optional', () => {
    assert.equal(review.safeParse({ ...valid, orderNumber: '', phone: '' }).success, true);
    assert.equal(review.safeParse({ ...valid, phone: 'abc' }).success, false);
  });
});

describe('contact and newsletter validation', () => {
  it('requires 10+ characters in the message', () => {
    const base = { name: 'قارئ', message: 'هل يتوفر الكتاب في نسخة رقمية؟', locale: 'ar' };
    assert.equal(contact.safeParse(base).success, true);
    assert.equal(contact.safeParse({ ...base, message: 'مرحبا' }).success, false);
    assert.equal(contact.safeParse({ ...base, email: 'bad@' }).success, false);
  });

  it('requires explicit newsletter consent', () => {
    const base = { email: 'Reader@Example.com', locale: 'en' };
    assert.equal(newsletter.safeParse(base).success, false, 'consent is required');
    assert.equal(newsletter.safeParse({ ...base, consent: false }).success, false);
    assert.equal(newsletter.safeParse({ ...base, consent: true, source: 'footer' }).success, true);
  });

  it('lowercases newsletter emails', () => {
    const parsed = newsletter.safeParse({ email: 'Reader@Example.com', consent: true, locale: 'en' });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.email, 'reader@example.com');
  });
});
