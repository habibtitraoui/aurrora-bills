import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { maskEmail, maskPhone } from './logger';

describe('logger privacy helpers', () => {
  it('masks the local part of an e-mail but keeps the domain', () => {
    assert.equal(maskEmail('sara@example.com'), 's***@example.com');
    assert.equal(maskEmail('a@example.com'), 'a@example.com');
    assert.equal(maskEmail(null), '');
  });

  it('masks most of a phone number but keeps the prefix', () => {
    assert.equal(maskPhone('+213555123456'), '+21355****56');
    assert.equal(maskPhone('12345678'), '12****');
    assert.equal(maskPhone(undefined), '');
  });
});
