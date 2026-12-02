# Production-readiness review — follow-ups

This file records the findings from the readiness audit that were **not**
implemented, either because they need a product decision, a data migration, or
a re-architecture that does not belong in a hardening PR. Each item lists the
trade-off so it can be scheduled deliberately.

## 1. Catalogue pagination in SQL (High, perf/scale)

**Where.** `src/lib/services/catalog.ts:listBooks` (and `listAnnouncements` in
`src/lib/services/content.ts`).

**Problem.** The query fetches up to 500 books with all translations, formats,
images and series links, sorts them in JavaScript, and only then slices the
requested page. Past 500 matching rows the catalogue silently truncates, and
`LIMIT/OFFSET` pagination is impossible because price and title sorting happen
after the row set is loaded (price is derived from `book_formats`, and the title
depends on the requested locale's translation).

**Proposal.** Push filtering, sorting and pagination into SQL:

- join `book_translations` for the active locale and sort on `title`;
- join the cheapest available `book_formats` row (a lateral subquery) and sort
  on that price;
- return `total` with a `count(*)` over the same predicates;
- keep `toBookView` for shaping, operating on one page of rows.

**Trade-off.** Roughly a day of work plus a rewrite of the catalogue tests; the
public pages need a load test with a few thousand books to confirm plan
quality. Until then the truncation threshold should be monitored.

## 2. Dependency upgrades (Medium, security)

`npm audit --omit=dev` reports four highs: `drizzle-orm <0.45.2` (unquoted SQL
identifier injection — **not reachable here**: the codebase contains no
`sql.raw`/`sql.identifier`), `nodemailer <=10.1.3` (SMTP command injection),
`sharp <=0.35.5` (libvips/libheif/librsvg CVEs) and `zod <4.6.6` (memory
exhaustion).

Every fix is a **forced major upgrade** (drizzle 0.45, nodemailer 10, sharp
0.35, zod 4). Each needs its own PR with a regression pass over the order flow
and PDF rendering, which is why they are not bundled into this hardening work.
CI reports the audit but does not fail on it (see the workflow comment).

## 3. Shared rate-limit / cache store (Medium, scale)

`src/lib/rate-limit.ts` keeps counters in a process-local `Map`. On Vercel each
serverless instance has its own counters, so the effective limit is
`limit × instances`. The same applies to `settings.ts`'s per-process request
cache after a write.

**Proposal.** Move both to a shared store (Upstash Redis or a Postgres table) —
one table with `(key, window_start, count)` and an upsert would avoid a new
dependency. **Trade-off:** an extra round trip on every public POST, and the
in-memory version remains correct for single-instance hosting, so this is only
worth doing when the deployment actually runs several instances.

## 4. Order access-token hashing (Low, security/data)

`orders.access_token` is stored in plain text and compared with `=`. A database
leak therefore exposes every guest order's PII, and the comparison is not
constant-time (a 192-bit random token makes the timing angle impractical).

**Why not done.** It requires a data migration (hash existing tokens, which
would break links already e-mailed to customers) and a dual-read window.
**Proposal.** Add `access_token_hash`, backfill with `sha256`, accept either
value for one release, then drop the plaintext column.

## 5. Nonce-based CSP (Low, security)

The current policy allows `'unsafe-inline'` for scripts because Next.js
bootstraps hydration with inline tags. A nonce per request would tighten it, but
nonces force every page to be dynamic and would undo the ISR caching restored
in this branch.
