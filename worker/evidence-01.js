/* Batch 2 evidence foundation (owner approved all 22, 2026-12-31): coverage
   counters, field-presence inventory and season drop counters. Recording
   only — counts and field paths, never values, never a price shown, and
   nothing here changes a probability, a gate or a pick. Ice hockey only. */
import { scopeOf } from "./registry.js";

/* Which fields actually stand in payloads already fetched, counted by path.
   Values are never stored, so an inventory can be kept and shown as counts. */
export function fieldInventory(payloads, opt) {
  const maxDepth = (opt && opt.maxDepth) || 6, seen = {};
  const walk = (v, path, depth) => {
    if (!v || typeof v !== "object" || depth > maxDepth) return;
    if (Array.isArray(v)) { v.forEach((x) => walk(x, path + "[]", depth + 1)); return; }
    for (const k of Object.keys(v)) {
      const p = path ? path + "." + k : k;
      seen[p] = (seen[p] || 0) + 1;
      walk(v[k], p, depth + 1);
    }
  };
  const list = Array.isArray(payloads) ? payloads : [payloads];
  list.forEach((p) => walk(p, "", 0));
  return { v: 1, payloads: list.length, seen };
}
export function mergeInventory(a, b) {
  if (!a) return b; if (!b) return a;
  const seen = Object.assign({}, a.seen);
  for (const [k, n] of Object.entries(b.seen || {})) seen[k] = (seen[k] || 0) + n;
  return { v: 1, payloads: (a.payloads || 0) + (b.payloads || 0), seen };
}

/* market id -> engine key; 406 winner and 412 overtime total are recorded
   for coverage/closing only, never played (locked choice) */
export const MARKET_KEY = { 18: "ft", 19: "team_a", 20: "team_b", 446: "p1", 410: "handicap", 412: "ft_ot", 406: "winner" };
const blankBook = () => ({ copies: 0, lines: 0, shut: 0, quoteAtPresent: 0, quoteAtMissing: 0 });
const blankMarket = () => ({ lines: 0, pricesPresent: 0, shut: 0 });
const blankLeague = () => ({ fixtures: 0, copies: 0, lines: 0 });

/* Coverage of book copies already read ({book,id,at,quoteAt,start,league,
   p:{"18|5.5":[a,b]},shut:{...}}): fixtures, lines, prices present (counted
   only), quote-time presence and age, by book/market/league group. */
export function coverageCounters(copies, now) {
  const out = { v: 1, at: Number(now) || null, fixtures: 0, copies: 0, lines: 0, shut: 0,
    pricesPresent: 0, pricesMissing: 0, quoteAtPresent: 0, quoteAtMissing: 0,
    quoteAge: { fresh30: 0, stale30to90: 0, over90: 0, future: 0, unknown: 0 },
    byBook: {}, byMarket: {}, byLeague: {} };
  const seenFixtures = new Set(), seenLeagueFixture = new Set();
  for (const c of Array.isArray(copies) ? copies : []) {
    if (!c || typeof c !== "object" || !c.book) continue;
    out.copies++;
    const book = out.byBook[c.book] || (out.byBook[c.book] = blankBook());
    book.copies++;
    const group = scopeOf(c.league, c.cat).group;
    const lg = out.byLeague[group] || (out.byLeague[group] = blankLeague());
    lg.copies++;
    const fid = String(c.id || "");
    if (fid && !seenFixtures.has(fid)) { seenFixtures.add(fid); out.fixtures++; }
    const lf = group + "|" + fid;
    if (fid && !seenLeagueFixture.has(lf)) { seenLeagueFixture.add(lf); lg.fixtures++; }
    const q = Number(c.quoteAt) || 0;
    if (!q) { out.quoteAtMissing++; book.quoteAtMissing++; out.quoteAge.unknown++; }
    else {
      out.quoteAtPresent++; book.quoteAtPresent++;
      const age = Number(now) - q;
      if (age < -5 * 60e3) out.quoteAge.future++;
      else if (age <= 30 * 60e3) out.quoteAge.fresh30++;
      else if (age <= 90 * 60e3) out.quoteAge.stale30to90++;
      else out.quoteAge.over90++;
    }
    for (const [key, pair] of Object.entries(c.p || {})) {
      const id = key.split("|")[0].split(":")[0], mk = MARKET_KEY[id] || "other";
      const m = out.byMarket[mk] || (out.byMarket[mk] = blankMarket());
      out.lines++; book.lines++; lg.lines++; m.lines++;
      for (const p of Array.isArray(pair) ? pair : []) {
        if (Number(p) > 1 && Number(p) < 1000) { out.pricesPresent++; m.pricesPresent++; }
        else out.pricesMissing++;
      }
    }
    for (const key of Object.keys(c.shut || {})) {
      const id = key.split("|")[0].split(":")[0], mk = MARKET_KEY[id] || "other";
      const m = out.byMarket[mk] || (out.byMarket[mk] = blankMarket());
      out.shut++; book.shut++; m.shut++;
    }
  }
  return out;
}

/* Add two counter objects of the same shape (a day is the sum of its passes).
   The `at` stamp is not summed: the newer one stands. */
export function mergeCounters(a, b) {
  if (!a) return b; if (!b) return a;
  const out = Array.isArray(a) ? [] : {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    out[k] = k === "at" ? Math.max(Number(x) || 0, Number(y) || 0) || null
      : typeof x === "number" && typeof y === "number" ? x + y
      : x && y && typeof x === "object" && typeof y === "object" ? mergeCounters(x, y)
      : x === undefined ? y : x;
  }
  return out;
}

/* Season drop counters: why each listed game was kept or dropped by the
   season store's packGame rules, counted — the survivorship/walkover hole
   becomes a number instead of a silence. Mirrors tools/season-store.mjs. */
const whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0;
const pair = (x) => (x && whole(x.home) && whole(x.away) ? [Number(x.home), Number(x.away)] : null);
export function seasonDropReason(m, now) {
  if (!m || typeof m !== "object" || !m.teams || !m.teams.home || !m.teams.away) return "malformed";
  if (m.walkover) return "walkover";
  if (m.abandoned || m.retired || m.disqualified) return "abandoned";
  if (m.postponed || m.canceled || m.cancelled) return "postponed";
  if (m.status && m.status._id != null && Number(m.status._id) < 100) return "not_finished";
  const p = m.periods || {}, r = m.result || {}, t = Number(m.time && m.time.uts);
  const hi = Number(m.teams.home.uid), ai = Number(m.teams.away.uid), end = pair(r);
  const three = [pair(p.p1), pair(p.p2), pair(p.p3)], all = three.every(Boolean), ft = pair(p.ft);
  const how = String(r.period || "").toLowerCase();
  if (!(t > 0) || t > (Number(now) || Date.now()) / 1000 + 86400) return "bad_time";
  if (!(hi > 0) || !(ai > 0) || hi === ai) return "bad_ids";
  if (!end) return "no_result";
  const sum = all ? [0, 1].map((k) => three[0][k] + three[1][k] + three[2][k]) : null;
  const over = !!pair(p.ot) || !!pair(p.ap) || /^(ot|ap|aet|p)$/.test(how);
  const reg = sum || ft || (over ? null : end);
  if (!reg) return "no_regulation";
  const level = reg[0] === reg[1], more = end[0] !== reg[0] || end[1] !== reg[1];
  if (end[0] < reg[0] || end[1] < reg[1] || end[0] > 30 || end[1] > 30 ||
      (more && (!level || Math.abs(end[0] - end[1]) > 1)) ||
      (all && ft && (ft[0] !== sum[0] || ft[1] !== sum[1]))) return "score_mismatch";
  return "kept";
}
export function seasonDropCounters(matches, now) {
  const out = { v: 1, listed: 0, kept: 0, walkover: 0, abandoned: 0, postponed: 0,
    not_finished: 0, bad_time: 0, bad_ids: 0, no_result: 0, no_regulation: 0,
    score_mismatch: 0, malformed: 0 };
  for (const m of Array.isArray(matches) ? matches : []) {
    out.listed++;
    out[seasonDropReason(m, now)]++;
  }
  return out;
}
