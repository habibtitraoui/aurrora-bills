/**
 * Serialises structured data for a `<script type="application/ld+json">` block.
 *
 * `JSON.stringify` alone is not safe inside an HTML `<script>`: a string
 * containing `</script>` closes the element early, and `<!--` opens an HTML
 * comment state, both of which allow an admin-provided title to inject markup.
 * The three characters that can change the HTML tokenizer state are escaped to
 * their `\uXXXX` form, which stays valid JSON, plus U+2028/U+2029 (legal in
 * JSON, illegal in older JavaScript string literals).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
