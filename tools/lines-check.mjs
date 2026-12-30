/* Design: Do the lines come to the app? The coming games are asked for at our own server as the app does it: how many of them have lines, how many boxes, from which of the three bookmakers, how old, and how
   many boxes another bookmaker confirms, league by league. Only our own server is asked, never a bookmaker. Only counts are printed: no line, no price and no pick.
   The same file stands in the ice hockey, American football, tennis and baseball engines; the server's addresses stand in worker/books-sport.js (APP).   PIN=... node tools/lines-check.mjs [hours, 30] */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { APP, MARKETS } from "../worker/books-sport.js";
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", part = (spec) => (/(?:^|[|&])[a-z]+nr=(\d)/.exec(String(spec || "")) || [])[1] || "", lineIn = (spec) => { const m = /(?:^|[|&])(?:total|hcp)=(-?[\d.]+)/.exec(String(spec || "")); return m ? Number(m[1]) : null; }, mid = (l) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : null);
/* tennis packs its list: a line is [box, line, market, specifier, first side, open, second side, open, main, ...] and the event says whose it is (src, lb), when it was read (la, lm) and what the others show (ot) */
export function unpacked(c) {
  const by = (o, k, all) => (o && o[k] != null ? o[k] : all);
  return { eventId: c.id, estimateStartTime: c.t, __tcat: c.cat, __tn: c.tn, markets: (c.L || []).map((x) => ({ id: x[2], specifier: x[3], status: 0, suspended: !(x[5] && x[7]), favourite: x[8], book: String(by(c.lb, x[0], c.src || "?")).toLowerCase(), at: by(c.lm, x[0], c.la), others: by(c.ot, x[0], {}) })) };
}
/* one game: its boxes, and what the other bookmakers say of each */
export function gameOf(markets, now) {
  const by = new Map(), out = { boxes: 0, closed: 0, books: {}, ages: [], same: 0, near: 0, apart: 0, alone: 0 };
  for (const m of markets || []) { const k = (m._rid || m.id) + ":" + part(m.specifier); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  for (const list of by.values()) { out.boxes++; const open = list.filter((m) => m.suspended !== true && Number(m.status) === 0), main = open.find((m) => Number(m.favourite) === 1) || open[0]; if (!main) { out.closed++; continue; }
    const book = main.book || "?", l = lineIn(main.specifier), others = Object.values(main.others || {}); out.books[book] = (out.books[book] || 0) + 1; if (main.at) out.ages.push((now - main.at) / 6e4);
    if (!others.length) out.alone++; else if (others.some((x) => x === l)) out.same++; else if (others.some((x) => Math.abs(x - l) <= 1)) out.near++; else out.apart++; }
  return out;
}
/* one line for each league: how full its games are. games: [{ league, markets }] */
export function table(games, now) {
  const by = new Map(); for (const g of games) { const x = by.get(g.league) || { n: 0, got: 0, boxes: [], closed: 0, books: {}, ages: [], same: 0, near: 0, apart: 0, alone: 0 }, a = gameOf(g.markets, now); by.set(g.league, x); x.n++; if (!a.boxes) continue; x.got++; x.boxes.push(a.boxes); for (const k of ["closed", "same", "near", "apart", "alone"]) x[k] += a[k]; x.ages.push(...a.ages); for (const b of Object.keys(a.books)) x.books[b] = (x.books[b] || 0) + a.books[b]; }
  return [...by].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => k + ": lines for " + x.got + " of " + x.n + " games" + (x.got ? ", boxes " + Math.min(...x.boxes) + "-" + Math.max(...x.boxes) + (x.closed ? " (" + x.closed + " closed)" : "") + ", from " + Object.entries(x.books).sort((a, b) => b[1] - a[1]).map(([b, n]) => b + " " + n).join(", ") + ", read " + Math.max(0, Math.round(mid(x.ages) || 0)) + " min ago in the middle, the oldest " + Math.max(0, Math.round(Math.max(0, ...x.ages))) + "; confirmed " + x.same + ", within a point " + x.near + ", further apart " + x.apart + ", only one shows " + x.alone : ""));
}
export const eventsIn = (j) => (j && Array.isArray(j.events) ? j.events.map((e) => (Array.isArray(e.L) ? unpacked(e) : e)).map((e) => ({ e, t: e.tournament || {}, c: e.category || {} })) : ((j && j.data && j.data.tournaments) || []).flatMap((t) => (t.events || []).map((e) => ({ e, t, c: { name: t.categoryName } }))));
async function run() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8"), m = /WORKER(?:_BASE)?_URL = "(https:\/\/[a-z0-9.-]+\.workers\.dev)/.exec(html); if (!m) throw new Error("the address of the server stands nowhere in the page");
  const base = m[1], pin = String(process.env.PIN || "").replace(/\s+/g, ""), wait = { signal: AbortSignal.timeout(150e3) }; let lk = "";
  if (pin) { const j = await (await fetch(base + "/lock/v1/unlock", { ...wait, method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin }) })).json().catch(() => null); lk = j && j.token || ""; if (!lk) console.log("::warning::The server gave no token for the PIN."); }
  const get = async (p) => { const r = await fetch(base + p + (lk ? (p.includes("?") ? "&" : "?") + "lk=" + encodeURIComponent(lk) : ""), wait), j = await r.json().catch(() => null); if (!r.ok) console.log(p.split("?")[0] + " answered " + r.status + " " + String(j && j.error || "")); return r.ok ? j : null; };
  const now = Date.now(), until = now + (Number(process.argv[2]) || 30) * 36e5, all = []; for (let i = 1; i <= 8; i++) { const j = await get(APP.list.replace("{page}", i)); if (!j) break; if (i === 1) console.log("The list of games: provider " + (j.provider || "?") + (j.readAt ? ", read (min ago) " + JSON.stringify(Object.fromEntries(Object.entries(j.readAt).map(([k, t]) => [k, t ? Math.round((now - t) / 6e4) : null]))) : "")); all.push(...eventsIn(j)); if (!APP.list.includes("{page}") || j.endOfData !== false) break; }
  const soon = all.filter((x) => Number(x.e.estimateStartTime) > now && x.e.estimateStartTime < until); console.log(all.length + " games in the list, " + soon.length + " of them in the next " + Math.round((until - now) / 36e5) + " hours.");
  /* one by one as the page opens a game, or many in one answer */
  if (APP.many) for (let i = 0; i < soon.length; i += 15) { const ids = soon.slice(i, i + 15).map((x) => num(x.e.eventId)), j = await get(APP.many + ids.join(",")); for (const x of soon.slice(i, i + 15)) { const a = j && j.events && j.events["sr:match:" + num(x.e.eventId)]; x.markets = a ? a.markets : []; } }
  const lines = table(soon.map((x) => ({ league: [x.c.name || x.e.__tcat, x.t.name || x.e.__tn].filter(Boolean).join(" "), markets: x.markets || x.e.markets })), Date.now()); for (const l of lines) console.log("  " + l);
  /* the first game once more, asked for alone: this is where a bookmaker is asked at that moment */
  if (soon.length) { const j = await get(APP.one + "sr:match:" + num(soon[0].e.eventId)), d = j && (j.data || j), g = gameOf(d && (d.tn && d.tn.L ? unpacked(d.tn) : d).markets, Date.now()); console.log("The next game, opened alone: " + g.boxes + " of at most " + Object.keys(MARKETS).length + " kinds of boxes, read " + Math.max(0, Math.round(Math.min(...g.ages, 1e4))) + " min ago."); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Lines check: " + (e && e.message || e)); process.exitCode = 1; });
