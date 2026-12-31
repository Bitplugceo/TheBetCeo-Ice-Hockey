/* Split part 2 of 2 of tools/lines-core.mjs (maximum-split pilot; behaviour unchanged). */
import * as S from "../worker/lines-sport.js";
import { crossed } from "../worker/books.js";
import { CLOSE_WITHIN_MS, HOUR, OPEN_BEFORE_MS, dayOf, look, moved, turn } from "./lines-core-01.mjs";
export function loadDay(st, day, file) {
  const games = (file && file.games) || {}; st.days.set(day, games);
  for (const id of Object.keys(games)) st.at.set(id, day);
}
export function gameAt(st, id, start) {
  const day = dayOf(start), was = st.at.get(id); if (!st.days.has(day)) st.days.set(day, {});
  if (was && was !== day) { st.days.get(day)[id] = st.days.get(was)[id]; delete st.days.get(was)[id]; st.changed.add(was); }
  const games = st.days.get(day), g = games[id] || (games[id] = {}); st.at.set(id, day); st.changed.add(day); return g;
}
export function addLines(book, at, m) {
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
export const ENDED = new Set(S.ENDED), VOID = new Set(S.VOID);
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
