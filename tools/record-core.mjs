/* Design: What the tracked picks are worth. A finished pick is judged at the line it was played at and at the bookmaker's middle line of that moment, and both
   get the odds the line recorder saw nearest to the time of the pick (tools/lines-job.mjs). A price that is missing changes nothing: the pick still counts as
   won or lost, it only stays out of the sum of money. The odds stand nowhere in the pick itself, so they can never block or change a prediction.
   A bet: { game, market, kind, side: 0 Over/Home or 1 Under/Away, line, mid, actual, chance, midChance, at, start, auto, formula } */
export const KINDS = { ft: ["18", "total"], team_a: ["19", "total"], team_b: ["20", "total"], p1: ["446.1", "total"], handicap: ["410", "handicap"] };
const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x)), time = (x) => (num(x) !== null ? num(x) : Date.parse(x) || 0);

/* LOCKED NOTE #1606: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function betOf(p) {
  const kind = KINDS[String((p && p.marketKey) || "")], game = /^(?:sr:match:)?(\d+)$/.exec(String((p && p.eventId) || "")); if (!kind || !game) return null;
  const s = String(p.side || "").toUpperCase(), side = s === "OVER" || s === "TEAM_A" || s === "HOME" ? 0 : s === "UNDER" || s === "TEAM_B" || s === "AWAY" ? 1 : null, line = num(p.line), score = String(p.actualScore == null ? "" : p.actualScore);
  const actual = kind[1] === "handicap" ? num((/Team A margin (-?\d+)/.exec(score) || [])[1]) : num(score), st = String(p.resultStatus || "").toLowerCase(); if (side === null || line === null) return null;
  return { game: game[1], market: p.marketKey, id: kind[0], kind: kind[1], side, line, mid: num(p.midLine) === null ? line : num(p.midLine), actual, status: st, chance: num(p.winProbability), midChance: num(p.midLine) === null ? num(p.winProbability) : num(p.midWinProbability),
    at: time(p.createdAt), start: time(p.eventDate), auto: p.auto === true, formula: String(p.formula || "").split("/")[0] || "before versions" };
}
/* 1 won, 0 lost, null given back or without a result */
export function wonAt(b, line) { if (b.actual === null) return null; const d = (b.kind === "handicap" ? b.actual + line : b.actual - line) * (b.side ? -1 : 1); return d === 0 ? null : d > 0 ? 1 : 0; }
/* the odds at one line, from the list seen nearest to the time of the pick; SportyBet's, else Cloudbet's */
export function oddsAt(games, b, line) {
  const g = games[b.game]; if (!g) return null;
  for (const src of ["sb", "cb"]) {
    const x = g[src] && g[src].m && g[src].m[b.id]; if (!x) continue;
    const seen = [x.o, x.c].filter(Boolean).sort((p, q) => Math.abs(p[0] - b.at) - Math.abs(q[0] - b.at));
    for (const [, rows] of seen) { const r = rows.find((v) => Math.abs(v[0] - line) < 1e-6 && v.length > 4); if (r) return r[3 + b.side] / 100; }
  }
  return null;
}
/* one bet for each market of a game: the newest */
export function newest(bets) { const m = new Map(); for (const b of bets) { const k = b.game + "|" + b.market, o = m.get(k); if (!o || b.at > o.at) m.set(k, b); } return [...m.values()]; }
/* won, lost and, where the odds are known, what 100 staked on each brought back */
export function sum(list, lineOf, games) {
  const t = { n: 0, won: 0, priced: 0, odds: 0, back: 0, wonPriced: 0, low: 0 };
  for (const b of list) { const line = lineOf(b), w = wonAt(b, line); if (w === null) continue; t.n++; t.won += w; const o = games ? oddsAt(games, b, line) : null; if (o) { t.priced++; t.odds += o; t.back += w * o; t.wonPriced += w; if (o < 1.5) t.low++; } }
  return t;
}
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "-");
export const tell = (t) => t.won + " of " + t.n + " won (" + pct(t.won, t.n) + ")" + (t.priced ? "; with known odds " + t.wonPriced + " of " + t.priced + " (" + pct(t.wonPriced, t.priced) + "), average odds " + (t.odds / t.priced).toFixed(2) + ", under 1.50: " + t.low + ", 100 staked brought back " + ((100 * t.back) / t.priced).toFixed(1) : "");
