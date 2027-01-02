/* Design (owner, 1 Jan 2027): lines come from Bangbet only. SportyBet
   supplies only its market catalogue for the game (which markets it
   lists, and when that was read): a market it lists may play at the
   Bangbet line; not listed / stale / absent catalogue is NO PLAY for
   that market only, decided on the page. Odds are used transiently
   here only to identify the main line; they are never stored beside
   a pick or used in any decision. SportyBet direct booking (owner,
   2 Jan 2027, #56): the main market carries SportyBet's catalogue
   ids, and its odds are served for display only when SportyBet's
   catalogue holds that same main line. Main line only (owner,
   2 Jan 2027, #54): of each market box only the main (mid) line is
   served, never an alternate (main 6.5, not 5.5/4.5). Nothing older than 90
   minutes counts as a line, and a box Bangbet does not show stays
   empty. A box closed for a moment keeps its line (locked #19). */
import { MARKETS, NAMES, PART_WORD } from "./books-sport.js"; import { sportyPrices, MAX_AGE_MS, crossed } from "./books.js";
const TITLE = { bangbet: "Bangbet" }, NTH = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th" };
/* Batch 1: one line-sanity rule all books before join — absolute bounds
   per market, quarter steps allowed, impossible lines neither serve nor
   confirm. Settlement basis stored per market. */
const BOUNDS = { 18: [2.5, 12.5], 412: [2.5, 12.5], 19: [0.5, 7.5], 20: [0.5, 7.5], 446: [0.5, 4.5], 410: [-9.5, 9.5] };
export function lineSane(id, line) {
  const b = BOUNDS[id], l = Number(line);
  if (!b) return true; /* winner etc: no bound, never played */
  return Number.isFinite(l) && Math.abs(l * 4 - Math.round(l * 4)) < 1e-9 && l >= b[0] && l <= b[1];
}
export const basisOf = (id) => String(id) === "410" ? "ot-inclusive" : "regulation";
const boxOf = (key) => key.split("|")[0], lineOf = (key) => { const s = key.split("|")[1]; return s === "" ? null : s.includes(",") ? s : Number(s); }; /* a total and a handicap at once stay together as they are */

/* SportyBet's stored copy: catalogue only (which markets it lists); own: its way to write each line, for identification */
export function sportyCopy(ev, at) {
  const own = {}, shut = {}, p = sportyPrices(ev.markets);
  for (const m of Array.isArray(ev.markets) ? ev.markets : []) for (const k of Object.keys(sportyPrices([Object.assign({}, m, { suspended: false, status: 0, outcomes: (m && m.outcomes || []).map((o) => (o ? { id: o.id, odds: 2, isActive: 1 } : o)) })]))) { own[k] = String(m.specifier || ""); if (!p[k]) shut[k] = at; }
  return { v: 1, book: "sportybet", at, start: Number(ev.estimateStartTime), home: String(ev.homeTeamName || ""), away: String(ev.awayTeamName || ""), p, shut, own };
}
/* the main line of a box: the pair closest to 50/50 */
export function mainKey(p, keys) {
  let best = null, gap = Infinity; for (const k of keys) { const v = p[k]; if (!v || v.length !== 2) continue; const g = Math.abs(1 / v[0] - 1 / v[1]); if (g < gap - 1e-9) { gap = g; best = k; } } return best || keys[0] || null;
}
const group = (p, ok = () => true) => { const out = {}; for (const k of Object.keys(p || {})) if (ok(k)) (out[boxOf(k)] = out[boxOf(k)] || []).push(k); return out; };
function market(copy, key, prices, main, names, own, paid, table, display) {
  const [id, part] = boxOf(key).split(":"), [ids, ln, pn, set, words] = MARKETS[id], l = lineOf(key), two = ids[0] === "12" ? ["Over", "Under"] : ids[0] === "74" ? ["Yes", "No"] : [names.home, names.away];
  const text = String(table[id]).replace(/\bQ\b/, part ? (NTH[part] || part + "th") + " " + PART_WORD : "").replace(/\bH\b/, names.home).replace(/\bA\b/, names.away);
  /* the numbers of the outcomes stay what they are everywhere, so a pick can be booked at SportyBet as it stands */
  return { id, name: text, desc: text, specifier: own || [...Object.keys(set || {}).map((k) => k + "=" + set[k]), ...(ln ? [].concat(ln).map((k, i) => k + "=" + String(l).split(",")[i]) : []), part ? pn + "=" + part : ""].filter(Boolean).join("|"), status: !prices ? 2 : 0, favourite: main ? 1 : 0, cbMain: main, suspended: !prices, book: copy.book, at: copy.at,
    outcomes: ids.map((o, i) => ({ id: o, desc: words ? words[i] : ids.length === 3 && ids[1] === "2" ? [names.home, "Draw", names.away][i] : two[i] || "", isActive: prices ? 1 : 0,
      ...(prices && display && Number(display[i]) > 1 ? { odds: Number(display[i]) } : {}) })) }; /* odds display only (#56): SportyBet catalogue odds of this same main line, never a decision */
}
/* copies: Bangbet's kept lines and SportyBet's catalogue copy.
   Returns { markets, catalogue, catalogueAt, confirm, lead, at, books }
   or null when Bangbet has no line of the last 90 minutes. catalogue
   is the list of market boxes SportyBet lists (market-level only). */
export function joinLines(copies, names, now, paid = false, table = NAMES) {
  const all = (copies || []).filter((c) => c && c.p);
  const bang = all.filter((c) => c.book === "bangbet" && now - c.at >= -60e3 && now - c.at <= MAX_AGE_MS)
    .sort((a, b) => b.at - a.at)[0] || null;
  const sporty = all.filter((c) => c.book === "sportybet").sort((a, b) => b.at - a.at)[0] || null;
  const catalogue = sporty ? [...new Set([...Object.keys(sporty.p || {}), ...Object.keys(sporty.shut || {})].map(boxOf))] : null;
  const catalogueAt = sporty ? sporty.at : null;
  if (!bang) return null;
  const first = names && names.home && names.away ? names : bang.home ? bang : {};
  if (bang.home && bang.away && crossed(bang, first)) return null;
  const served = (k) => Object.prototype.hasOwnProperty.call(table, boxOf(k).split(":")[0]) && lineSane(boxOf(k).split(":")[0], lineOf(k));
  const open = group(bang.p, served), shut = group(bang.shut, (k) => served(k) && now - bang.shut[k] <= MAX_AGE_MS);
  const own = (sporty && sporty.own) || {};
  const boxes = new Set([...Object.keys(open), ...Object.keys(shut)]), markets = [];
  const confirm = { boxes: 0, same: 0, near: 0, other: 0, alone: 0, closed: 0 };
  for (const box of [...boxes].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) {
    confirm.boxes++;
    const listed = catalogue ? catalogue.includes(box) : null;
    if (!open[box]) {
      confirm.closed++;
      const main = shut[box].slice().sort((a, b) => (Number(lineOf(a)) || 0) - (Number(lineOf(b)) || 0))[Math.floor((shut[box].length - 1) / 2)];
      for (const k of [main]) { const m = market(bang, k, null, true, names, own[k], paid, table);
        m.sportyListed = listed; m.catalogueAt = catalogueAt; markets.push(m); }
      continue;
    }
    confirm.alone++;
    const main = mainKey(bang.p, open[box]);
    for (const k of [main]) { const m = market(bang, k, bang.p[k], true, names, own[k], paid, table, sporty && sporty.p ? sporty.p[k] : null);
      m.settlementBasis = basisOf(boxOf(k).split(":")[0]);
      m.sportyListed = listed; m.catalogueAt = catalogueAt;
      { m.verified = true; m.verifiedWiden = 0; }
      markets.push(m); }
  }
  if (!markets.length) return null;
  return { markets, catalogue, catalogueAt, confirm, lead: "bangbet", leadName: TITLE.bangbet, at: bang.at,
    books: { bangbet: { at: bang.at, ageMs: Math.max(0, now - bang.at), boxes: Object.keys(open).length, leads: confirm.boxes } } };
}
/* the games as one list (Bangbet lines; SportyBet catalogue games kept for the market check), each game once: [{ id, at, home, away, hi, ai, t: league number, tn, c: country number, cn, ut }]. sporty: SportyBet's stored games */
export function joinGames(all, sporty, now) {
  const out = new Map(), num = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
  for (const e of sporty || []) { const id = num(e && e.eventId); if (!id || !(e.estimateStartTime > now)) continue; const cat = e.sport && e.sport.category || {}; out.set(id, { id, at: Number(e.estimateStartTime), home: e.homeTeamName, away: e.awayTeamName, hi: num(e.homeTeamId), ai: num(e.awayTeamId), t: num(e.__tid), tn: String(e.__tn || ""), c: num(cat.id), cn: String(e.__tcat || cat.name || ""), from: "sportybet" }); }
  const G = all && all.bangbet && all.bangbet.games || {};
  for (const id of Object.keys(G)) { const g = G[id]; if (!(g.at > now) || !g.h || !g.a) continue; const had = out.get(id), i = g.l.indexOf(" - ");
    /* the newer list knows the start; SportyBet's own words for country and league stay */
    if (had) { if (Number(g.s) > 0) had.at = g.at; had.hi = had.hi || g.hi || ""; had.ai = had.ai || g.ai || ""; had.from = "both"; continue; }
    out.set(id, { id, at: g.at, home: g.h, away: g.a, hi: g.hi || "", ai: g.ai || "", t: g.t || "", tn: i > 0 ? g.l.slice(i + 3) : g.l, c: g.c || "", cn: i > 0 ? g.l.slice(0, i) : "", from: "bangbet" }); }
  return [...out.values()].sort((a, b) => a.at - b.at || Number(a.id) - Number(b.id));
}
