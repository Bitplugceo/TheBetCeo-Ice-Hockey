/* Batch 2 closing capture (owner approved all 22, 2026-12-31): same-book
   closing rows from copies already read by the three books, in the same cron
   pass. Zero added upstream requests. Exact T-2 is not achievable on a
   5-minute cron with gate-spaced book reads, so slots are T-60 / T-15 / last
   with measured minutesBeforeStart; a missed slot is recorded with its
   reason, never backfilled or labelled exact. Prices are recorded for later
   judging and never shown; reports carry counts only. Winner (406) and the
   overtime total (412) are recorded, never played. Ice hockey only. */
import { lineSane, basisOf } from "./book-lines.js";
import { hashOf, scopeOf, EVIDENCE_FLAGS } from "./registry.js";
import { MARKET_KEY } from "./evidence-01.js";

export const CLOSING_SLOTS = ["T-60", "T-15", "last"];
const PLAYED = ["ft", "team_a", "team_b", "handicap", "p1"];
const price = (v) => (typeof v === "number" && v > 1 && v < 1000 ? v : null);

/* which slot a capture belongs to, by measured minutes before start */
export function slotFor(minutesBeforeStart) {
  const m = Number(minutesBeforeStart);
  if (!Number.isFinite(m) || m < 0 || m > 75) return null;
  return m > 37 ? "T-60" : m > 7 ? "T-15" : "last";
}
const missedRow = (fixture, slot, now, reason) => ({ v: 1,
  closeId: "missed-" + hashOf([fixture.id, slot]), fixtureId: String(fixture.id),
  book: null, marketKey: null, marketId: null, periodnr: null, line: null,
  priceSide: null, priceOther: null, suspended: null, mainLine: null,
  quoteAt: null, capturedAt: now, slot, missed: reason, played: false, basis: null,
  minutesBeforeStart: Math.round((Number(fixture.start) - now) / 60e3),
  startAt: Number(fixture.start), startKnownAt: now, flag: EVIDENCE_FLAGS.closing });

/* fixture: {id, start, league, cat, main:{"ft|5.5":1}}; copies: book copies
   already read ({book, at, quoteAt, start, p:{"18|5.5":[a,b]}, shut:{...}}).
   Pure: no fetch, no store. An insane line neither closes nor confirms. */
export function closingRowsFor(fixture, copies, now) {
  if (!fixture || !fixture.id || !(Number(fixture.start) > 0)) return [];
  const mb = (Number(fixture.start) - now) / 60e3, slot = slotFor(mb);
  if (!slot) {
    /* started within the last 2h with no capture in this pass: every slot
       is missed, said plainly, never backfilled with a later price */
    if (mb < 0 && mb >= -120)
      return CLOSING_SLOTS.map((s) => missedRow(fixture, s, now, "not_captured_before_start"));
    return [];
  }
  const rows = [], main = fixture.main || {}, group = scopeOf(fixture.league, fixture.cat).group;
  const push = (book, key, pair, suspended, quoteAt, capturedAt) => {
    const [box, rest] = String(key).split("|"), [id, part] = box.split(":");
    const mk = MARKET_KEY[id]; if (!mk) return;
    const line = rest === "" || rest === undefined ? null : Number(rest);
    if (line !== null && !lineSane(id, line)) return;
    if (mk === "p1" && part && part !== "1") return; /* first period is the played box */
    rows.push({ v: 1, closeId: "close-" + hashOf([fixture.id, book, mk, line, slot]),
      fixtureId: String(fixture.id), book, marketKey: mk, marketId: String(id),
      periodnr: part || null, line, leagueGroup: group,
      priceSide: price(Array.isArray(pair) ? pair[0] : null),
      priceOther: price(Array.isArray(pair) ? pair[1] : null),
      suspended: !!suspended, mainLine: !!main[mk + "|" + line],
      played: PLAYED.includes(mk), basis: basisOf(id),
      quoteAt: Number(quoteAt) > 0 ? Number(quoteAt) : null,
      capturedAt: Number(capturedAt) || now, slot, missed: null,
      minutesBeforeStart: Math.round(mb), startAt: Number(fixture.start),
      startKnownAt: now, flag: EVIDENCE_FLAGS.closing });
  };
  for (const c of Array.isArray(copies) ? copies : []) {
    if (!c || !c.book) continue;
    for (const [key, pair] of Object.entries(c.p || {})) push(c.book, key, pair, false, c.quoteAt, c.at);
    for (const key of Object.keys(c.shut || {})) {
      const [box, rest] = key.split("|"), mk = MARKET_KEY[box.split(":")[0]];
      if (rows.some((r) => r.book === c.book && r.marketKey === mk && r.line === Number(rest))) continue;
      push(c.book, key, null, true, null, c.at);
    }
  }
  /* slots already past with no capture are missed, said plainly */
  for (const s of CLOSING_SLOTS) {
    if (s === slot) break;
    rows.push(missedRow(fixture, s, now, "not_captured_before_slot"));
  }
  return rows;
}

/* the close for judging later: freshest priced row captured at/before start,
   age <= 15 min (placeholder freshness bound); otherwise missing and
   excluded, never faked */
export function closeOf(rows, startAt) {
  const good = (Array.isArray(rows) ? rows : []).filter((r) => r && !r.missed &&
    r.capturedAt <= startAt && startAt - r.capturedAt <= 15 * 60e3 && r.priceSide !== null);
  return good.length ? good.sort((a, b) => b.capturedAt - a.capturedAt)[0] : null;
}
export function closingCounts(rows) {
  const bySlot = { "T-60": 0, "T-15": 0, last: 0, missed: 0 }, fixtures = new Set(), books = new Set();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r) continue;
    fixtures.add(r.fixtureId);
    if (r.book) books.add(r.book);
    if (r.missed) bySlot.missed++; else if (bySlot[r.slot] !== undefined) bySlot[r.slot]++;
  }
  return { rows: (rows || []).length, fixtures: fixtures.size, books: books.size, bySlot };
}
