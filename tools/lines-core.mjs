/* Design: Line history, second half (first half: worker/lines.js). The answers the Worker put away unread are taken apart here and folded into one file per
   game day: first line, every move, last line before the start and the final score of each game, all bookmakers under the same game number. The same
   file stands in the ice hockey, American football, tennis and baseball engines; what differs is in worker/lines-sport.js.
     games[id] = { t, h, a, l, c, li, hn, an, hi, ai, si, r: { s, r, ft, p, ot, at }, void, sb (SportyBet) | bb (Bangbet) | sp (Superbet): { first, last, seen, n, s, m: { "<market>": { p, o, c, mv } } } }
     o, c: first and last list of lines [time, rows]; a row: [line, chance of Over/Home in 1/10000, flags, price 1 x100, price 2 x100]
     mv: every move [time, main line, its chance, line where the bookmaker sees 50%, 0 open 1 closed 2 without a price, price over, price under]
     s: when the bookmaker looked at the game, in minutes, each as the difference to the one before
   A record marked cb is of a bookmaker that was read until 30 December 2026: it stays as it is. */
import * as S from "../worker/lines-sport.js"; import { crossed } from "../worker/books.js";
/* a slash in the name of a competition ("Europe/Africa") does not mean doubles, only one in the names of the players does */
const blocked = (league, h, a) => S.BLOCKED.test(league.join(" ").replace(/\//g, " ") + " " + h + " " + a);
export const MAIN = 1, CLOSED = 2, NO_PRICE = 4; /* no price: the line was shown without one */
const HOUR = 3600e3; export const OPEN_BEFORE_MS = 2 * HOUR, CLOSE_WITHIN_MS = 45 * 60e3;
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const r2 = (x) => Math.round(x * 100) / 100, whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0, number = (x) => { const m = /(\d+)$/.exec(String(x == null ? "" : x)); return m ? Number(m[1]) : null; };
const part = (text, name) => { const m = new RegExp("(?:^|[&|])" + name + "=([^&|]*)").exec(String(text || "")); return m ? m[1] : null; };

/* SportyBet's page. A row takes the bookmaker's own chance where it sends one, else the two prices with the margin taken out. */
const FIRST = new Set(["4", "1", "12", "1714"]), SECOND = new Set(["5", "2", "3", "13", "1715"]);
export function sportyRow(m) {
  const list = (Array.isArray(m.outcomes) ? m.outcomes : []).filter((o) => o && typeof o === "object"), one = list.find((o) => FIRST.has(String(o.id))), two = list.find((o) => SECOND.has(String(o.id))); if (list.length !== 2 || !one || !two) return null;
  const at = part(m.specifier, "total") !== null ? part(m.specifier, "total") : part(m.specifier, "hcp"), line = at === null ? 0 : parseFloat(at); if (!Number.isFinite(line)) return null;
  const a = Number(one.odds), b = Number(two.odds), priced = a > 1 && b > 1, sent = Number(one.probability), chance = one.probability != null && sent > 0 && sent < 1 ? sent : priced ? b / (a + b) : null; if (chance === null) return null;
  const closed = m.suspended === true || Number(m.status) !== 0 || !priced || Number(one.isActive) !== 1 || Number(two.isActive) !== 1;
  return [line, Math.round(chance * 1e4), (Number(m.favourite) === 1 ? MAIN : 0) | (closed ? CLOSED : 0)].concat(priced ? [Math.round(a * 100), Math.round(b * 100)] : []);
}
export function sportyMarkets(markets) {
  const out = {};
  for (const m of markets || []) {
    if (!m || !S.SPORTY.includes(String(m.id))) continue; const row = sportyRow(m); if (!row) continue;
    const nr = part(m.specifier, "(?:periodnr|quarternr|setnr)"), key = String(m.id) + (nr ? "." + nr : ""); (out[key] = out[key] || []).push(row);
  }
  return out;
}
export function packSporty(body, page, at) {
  const d = body && body.data, tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []), g = [];
  for (const t of tours) for (const e of (t && Array.isArray(t.events) ? t.events : [])) { if (!e || typeof e !== "object") continue;
    const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {}, league = String(tour.name || t.name || ""), country = String(c.name || t.categoryName || ""), start = Number(e.estimateStartTime), id = number(e.eventId), h = String(e.homeTeamName || ""), a = String(e.awayTeamName || "");
    if (!id || !(start > at) || Number(e.status) !== 0 || blocked([country, league], h, a)) continue;
    const m = sportyMarkets(e.markets); if (!Object.keys(m).length) continue;
    g.push({ i: id, t: start, h, a, hi: number(e.homeTeamId), ai: number(e.awayTeamId), l: league, li: number(tour.id || t.id), c: country, m });
  }
  return { v: 1, src: "sb", at, page, g };
}

/* what Bangbet (bb) or Superbet (sp) answered, as books.js keeps it: { "225|219.5": [over, under], "236:1|56.5": ... } and the closed lines in shut. raw: [[the kept answer, the game in its list], ...].
   Neither marks a main line: the one closest to even counts (look) */
export function packBook(raw, src, at) {
  const g = [];
  for (const one of Array.isArray(raw) ? raw : []) {
    const [k, x] = Array.isArray(one) ? one : []; if (!k || !(k.start > k.at) || blocked([k.league || ""], k.home, k.away)) continue; const m = {};
    const row = (key, r) => { const [box, l] = key.split("|"), [id, q] = box.split(":"); if (S.SPORTY.includes(id)) (m[q ? id + "." + q : id] = m[q ? id + "." + q : id] || []).push([Number(l || 0)].concat(r)); };
    for (const key of Object.keys(k.p || {})) { const [p, q] = k.p[key]; if (k.p[key].length === 2 && p > 1 && q > 1) row(key, [Math.round(1e4 * q / (p + q)), 0, Math.round(p * 100), Math.round(q * 100)]); }
    for (const key of Object.keys(k.shut || {})) row(key, [null, CLOSED]);
    const league = String(k.league || ""), cut = league.indexOf(" - ");
    if (Object.keys(m).length) g.push({ i: Number(k.id), t: k.start, h: String(k.home || ""), a: String(k.away || ""), hi: number(x && x.hi), ai: number(x && x.ai), l: cut > 0 ? league.slice(cut + 3) : league, li: number(x && x.t), c: cut > 0 ? league.slice(0, cut) : "", m });
  }
  return { v: 1, src, at, g };
}
/* one piece as the Worker put it away */
export const unpack = (p) => (p.src === "sb" ? packSporty(p.raw, p.page, p.at) : p.src === "bb" || p.src === "sp" ? packBook(p.raw, p.src, p.at) : null);

/* Sportradar's list of every game of one UTC day, with the final score, the score of regular time and each period where the game has them */
export function packScores(js, day, at) {
  const g = [], data = js && js.doc && js.doc[0] && js.doc[0].data, cats = data && data.sport && Array.isArray(data.sport.realcategories) ? data.sport.realcategories : [], team = (x) => { x = x || {}; return [String(x.name || ""), String(x.mediumname || ""), String(x.nickname || ""), String(x.abbr || "")]; }, pair = (x) => (x && whole(x.home) && whole(x.away) ? [Number(x.home), Number(x.away)] : undefined);
  for (const c of cats) for (const t of (c && Array.isArray(c.tournaments) ? c.tournaments : [])) for (const m of (t && Array.isArray(t.matches) ? t.matches : [])) {
    if (!m || !m._id || !m.teams || !m.teams.home || !m.teams.away || blocked([c.name, t.name], m.teams.home.name, m.teams.away.name)) continue;
    const p = m.periods || {}, per = [], px = {}; for (let i = 1; i <= 9; i++) { const x = pair(p["p" + i]); if (!x) continue; if (per.length === i - 1) per.push(x); else px[i] = x; /* after a gap: kept with its own number */ }
    g.push({ i: Number(m._id), t: Number(m._dt && m._dt.uts) * 1000 || 0, h: team(m.teams.home), a: team(m.teams.away), hi: number(m.teams.home.uid), ai: number(m.teams.away.uid), l: String(t.name || ""), li: t._utid != null ? Number(t._utid) : null,
      si: t.seasonid != null ? Number(t.seasonid) : m._seasonid != null ? Number(m._seasonid) : null, c: String(c.name || ""), w: /women|femen|femin|damen|ladies|\bw\b/i.test([c.name, t.name].join(" ")) ? 1 : undefined,
      ng: m.neutralground === true ? 1 : undefined, bo: Number(m.bestofsets) > 0 ? Number(m.bestofsets) : undefined, s: m.status && m.status._id != null ? Number(m.status._id) : null, ms: m.matchstatus != null ? String(m.matchstatus) : undefined, r: pair(m.result), ft: pair(p.ft), p: per.length ? per : undefined, px: Object.keys(px).length ? px : undefined, ot: pair(p.ot) });
  }
  return { v: 1, src: "sr", at, day, g };
}

/* the line where the bookmaker sees 50%, read between the two lines around it */
export function fairLine(rows) {
  const s = rows.filter((r) => r[1] !== null).sort((a, b) => a[0] - b[0]), even = s.find((r) => r[1] === 5000); if (even) return r2(even[0]); /* the line itself */
  for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; if (a[1] !== b[1] && (a[1] - 5000) * (b[1] - 5000) <= 0) return r2(a[0] + (b[0] - a[0]) * (a[1] - 5000) / (a[1] - b[1])); }
  return null;
}
/* one look at one market: [time, main line, its chance, fair line, state: 0 open, 1 closed, 2 shown without a price] */
export function look(at, rows) {
  if (!Array.isArray(rows) || !rows.length) return [at, null, null, null, 1];
  const open = rows.filter((r) => !(r[2] & (CLOSED | NO_PRICE))), bare = rows.filter((r) => (r[2] & (CLOSED | NO_PRICE)) === NO_PRICE), use = open.length ? open : bare.length ? bare : rows;
  const off = (r) => (r[1] === null ? 5000 : Math.abs(r[1] - 5000)), main = use.find((r) => r[2] & MAIN) || use.reduce((a, b) => (off(b) < off(a) ? b : a));
  /* the two prices of the main line, over and under or home and away, in hundredths; null = he shows none */
  const paid = (v) => (open.length && Number(v) > 100 ? Number(v) : null);
  const two = [paid(main[3]), paid(main[4])];
  return [at, main[0], main[1], fairLine(use), open.length ? 0 : bare.length ? 2 : 1].concat(two[0] || two[1] ? two : []);
}
/* a price that came, went, or moved by 0.05 is a move too */
const repaid = (a, b) => a[4] === 0 && b[4] === 0 && [5, 6].some((i) => !a[i] !== !b[i] || a[i] && Math.abs(a[i] - b[i]) >= 5);
const moved = (a, b) => !a || repaid(a, b) || a[1] !== b[1] || a[4] !== b[4] || (a[3] === null) !== (b[3] === null) /* the even line came or went */ || (a[3] !== null && b[3] !== null ? Math.abs(a[3] - b[3]) >= S.MOVE : Math.abs(a[2] - b[2]) >= 100);

/* a bookmaker that lists the teams the other way round is turned to the game's own order */
const turnRow = (key, r) => (S.SIDED.test(key) ? [0 - r[0], r[1] === null ? null : 1e4 - r[1], r[2]].concat(r.length > 3 ? [r[4], r[3]] : []) : r);
export function turn(m) { const out = {}; for (const k of Object.keys(m)) out[S.SWAP[k] || k] = m[k].map((r) => turnRow(k, r)); return out; }

export function newStore() { return { days: new Map(), at: new Map(), changed: new Set() }; }
export function loadDay(st, day, file) {
  const games = (file && file.games) || {}; st.days.set(day, games);
  for (const id of Object.keys(games)) st.at.set(id, day);
}
function gameAt(st, id, start) {
  const day = dayOf(start), was = st.at.get(id); if (!st.days.has(day)) st.days.set(day, {});
  if (was && was !== day) { st.days.get(day)[id] = st.days.get(was)[id]; delete st.days.get(was)[id]; st.changed.add(was); }
  const games = st.days.get(day), g = games[id] || (games[id] = {}); st.at.set(id, day); st.changed.add(day); return g;
}
function addLines(book, at, m) {
  if (at <= (book.seen || 0)) return false; /* a piece folded before */
  const min = Math.round(at / 60e3), sum = (book.s || (book.s = [])).reduce((x, y) => x + y, 0); book.s.push(min - sum); book.seen = at; book.n = (book.n || 0) + 1; book.m = book.m || {};
  for (const k of Object.keys(m)) {
    if (!Array.isArray(m[k]) || !m[k].length) continue;
    const x = book.m[k] || (book.m[k] = { o: null, c: null, mv: [] }), v = look(at, m[k]), bet = v[4] === 0;
    /* the first and the last list of lines: open ones, or lines without a price as long as the market was never open (p) */
    if (bet || (v[4] === 2 && !x.p)) { if (!x.o || (bet && !x.p)) x.o = [at, m[k]]; x.c = [at, m[k]]; if (bet) x.p = 1; }
    if (v[4] !== 1 && S.FULL.includes(k)) { book.first = book.first || at; book.last = at; }
    if (moved(x.mv[x.mv.length - 1], v)) x.mv.push(v);
  }
  return true;
}
const ENDED = new Set(S.ENDED), VOID = new Set(S.VOID);
export function foldPiece(st, piece) {
  /* a piece that is older than what the game holds, or read a second time, changes nothing: not its name, not its day */
  const old = (id, src) => { const day = st.at.get(id), g = day && st.days.get(day)[id]; return !!(g && g[src] && piece.at <= (g[src].seen || 0)); };
  let used = 0;
  for (const g of piece.g || []) {
    if (!g || !(g.t > 0)) continue;
    if (piece.src === "sr") {
      const x = gameAt(st, String(g.i), g.t); x.t = g.t; if (g.h[0]) { x.hn = g.h; x.an = g.a; } if (!x.h) { x.h = g.h[0]; x.a = g.a[0]; x.l = g.l; x.c = g.c; x.li = g.li; }
      for (const k of ["hi", "ai", "si", "w", "ng", "bo"]) if (g[k] != null) x[k] = g[k];
      if (VOID.has(g.s)) { x.void = g.s; delete x.r; delete x.st; } else if (g.r && (ENDED.has(g.s) || g.ms === "result")) { x.r = { s: g.s, r: g.r, ft: g.ft, p: g.p, px: g.px, ot: g.ot, at: piece.at }; delete x.st; delete x.void; } else { if (g.t > piece.at) { delete x.void; delete x.r; } /* planned again for later: it is no longer called off or over */ if (!x.r && !x.void) x.st = [g.s, g.ms || null, piece.at]; }
      used++; continue;
    }
    if (!(g.t > piece.at)) continue;
    /* every bookmaker names a game by the same number. SportyBet's words for teams and league stay; the start is the one of the newest look */
    const src = piece.src, id = String(g.i); if (old(id, src)) continue;
    const x = gameAt(st, id, g.t); x.t = g.t; for (const k of ["h", "a", "hi", "ai", "l", "li", "c"]) if (g[k] != null && g[k] !== "" && (src === "sb" || x[k] == null || x[k] === "")) x[k] = g[k];
    /* one that lists the teams the other way round is turned to the game's own order */
    if (addLines(x[src] || (x[src] = {}), piece.at, src !== "sb" && crossed({ home: g.h, away: g.a }, { home: x.h, away: x.a }) ? turn(g.m) : g.m)) used++;
  }
  return used;
}

/* how much of a finished day is really covered */
export function coverage(games, now) {
  const over = Object.values(games).filter((g) => g.t < now - 4 * HOUR), all = over.filter((g) => g.sb || g.bb || g.sp), pct = (n, of) => (of ? Math.round(1000 * n / of) / 10 : null);
  const book = (k) => { const b = all.filter((g) => g[k]), left = b.filter((g) => g[k].last).map((g) => (g.t - g[k].last) / 60e3).sort((x, y) => x - y);
    return { games: b.length, first: pct(b.filter((g) => g[k].first && g.t - g[k].first >= OPEN_BEFORE_MS).length, b.length), last: pct(b.filter((g) => g[k].last && g.t >= g[k].last && g.t - g[k].last <= CLOSE_WITHIN_MS).length, b.length), lastMin: left.length ? Math.round(left[left.length >> 1]) : null }; };
  return { games: all.length, of: over.length, both: all.filter((g) => [g.sb, g.bb, g.sp].filter(Boolean).length > 1).length, sb: book("sb"), bb: book("bb"), sp: book("sp"), score: pct(over.filter((g) => g.r || g.void).length, over.length) /* of every finished game, with lines or not */ };
}
/* what the folded pieces held: a source that answers without lines has to be seen */
export function pieceCount() { const c = () => ({ pieces: 0, looks: 0, ids: new Set(), open: 0, bare: 0, shut: 0, mk: {} }); return { sb: c(), bb: c(), sp: c(), sr: c() }; }
export function countPiece(all, piece) {
  const c = all[piece.src]; if (!c) return; c.pieces++;
  for (const g of Array.isArray(piece.g) ? piece.g : []) { if (!g || !g.m) continue; c.looks++; c.ids.add(g.i); if (piece.src !== "sr") for (const k of Object.keys(g.m)) c.mk[k] = (c.mk[k] || 0) + 1; if (piece.src !== "sr" && g.m[S.TOTAL]) c[["open", "shut", "bare"][look(0, g.m[S.TOTAL])[4]]]++; }
}
