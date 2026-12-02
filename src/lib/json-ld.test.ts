import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serializeJsonLd } from './json-ld';

describe('serializeJsonLd', () => {
  it('escapes characters that can break out of a script element', () => {
    const html = serializeJsonLd({ name: '</script><img src=x onerror=alert(1)>' });
    assert.ok(!html.includes('</script>'));
    assert.ok(!html.includes('<'));
    assert.ok(!html.includes('>'));
    assert.ok(html.includes('\\u003c'));
  });

  it('stays valid JSON after escaping', () => {
    const value = { name: 'a & b <c>', 'أ': '\u2028' };
    assert.deepEqual(JSON.parse(serializeJsonLd(value)), value);
  });
});
