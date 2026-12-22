/* Design: The replay. Every past game is worked out again as the app would have done it that day: from the games that had ended before it began, with the
   live formula of shared/ih-formula.js. Beside it stand the league's average alone, the team ratings, and every setting that may be tried. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { scoreboard, newCalls, call } from "./scoreboard.mjs"; import { prepare, follow, DAY } from "./ratings-core.mjs";
export const MARKETS = ["ft", "p1", "team_a", "team_b", "winner", "handicap"], LATER_FROM = Date.UTC(2025, 6, 1) / 1000; /* a setting is chosen on the seasons before this day and proved on the seasons after it */
const LONG = 40, LIVE = F.LIVE, set = (x) => Object.assign({}, LIVE, x), FALL = set({ window: 30, decay: 0.96 });
/* the first way is the live formula; then what much simpler and better numbers say; then the settings */
export const WAYS = [["live formula"], ["league average"], ["ratings"], ["half formula, half ratings"], ["quarter formula, rest ratings"], ["ratings, plain luck"], ["live formula, real spread"], ["window 30, decay 0.96, real spread"], ["ratings, level games as everywhere"],
  ["window 5", { window: 5 }], ["window 15", { window: 15 }], ["window 20", { window: 20 }], ["window 30", { window: 30 }], ["window 40", { window: 40 }],
  ["decay 0.85", { decay: 0.85 }], ["decay 0.96", { decay: 0.96 }], ["decay 1", { decay: 1 }], ["window 20, decay 0.96", { window: 20, decay: 0.96 }], ["window 30, decay 0.96", { window: 30, decay: 0.96 }], ["window 40, decay 0.97", { window: 40, decay: 0.97 }], ["window 40, decay 0.99", { window: 40, decay: 0.99 }],
  ["venue 0", { venue: 0 }], ["venue 0.25", { venue: 0.25 }], ["venue 1", { venue: 1 }], ["prior x0.5", { priorScale: 0.5 }], ["prior x1.5", { priorScale: 1.5 }], ["prior x2", { priorScale: 2 }],
  ["window 40, decay 0.97, venue 0", { window: 40, decay: 0.97, venue: 0 }], ["window 40, decay 0.99, venue 0, prior x1.5", { window: 40, decay: 0.99, venue: 0, priorScale: 1.5 }],
  ["no head-to-head", { h2hMax: 0 }], ["head-to-head x2", { h2h: 0.06, h2hMax: 0.3 }], ["period share 100", { share: 100 }], ["period share 1000", { share: 1000 }],
  ["tilt 0", { tilt: 0 }], ["tilt 1", { tilt: 1 }], ["no extra spread", { wide: 0 }], ["extra spread x2", { wide: 2 }]].map(([name, x]) => ({ name, cfg: x ? set(x) : null }));
const K = MARKETS.length, S = WAYS.length, low = (p) => -Math.log(Math.max(1e-9, p)), sum3 = (v) => v[0] + v[1] + v[2];

/* how a way did on one game: a loss and a miss for every market */
export function judge(m, real, loss, miss, s, n = S) {
  const put = (k, p, x) => { loss[k * n + s] = low(p); miss[k * n + s] = x; }, { h, a, fh, fa, p1 } = real, d = F.margins(m);
  /* the first period's own average, where the shape gives one */
  const f1 = m.p1 || (m.lamH + m.lamA) * m.share[0];
  put(0, m.totalDist[Math.min(2 * m.M, h + a)], Math.abs(h + a - m.lamH - m.lamA));
  if (p1 === null) { loss[n + s] = NaN; miss[n + s] = NaN; } else put(1, F.firstPeriod(m)[Math.min(14, p1)], Math.abs(p1 - f1));
  put(2, m.pH[Math.min(m.M, h)], Math.abs(h - m.lamH)); put(3, m.pA[Math.min(m.M, a)], Math.abs(a - m.lamA));
  /* some leagues end level games as a draw; then there is no winner to judge */
  if (fh === fa) { loss[4 * n + s] = loss[5 * n + s] = miss[4 * n + s] = miss[5 * n + s] = NaN; return; }
  const won = fh > fa ? m.pHomeWin : m.pAwayWin; put(4, won, won > 0.5 ? 0 : won < 0.5 ? 1 : 0.5); put(5, d[Math.max(0, Math.min(2 * m.M, m.M + fh - fa))], Math.abs(fh - fa - m.lamH + m.lamA));
}
/* a plain line for each market: the .5 line that an average game of the league goes over and under about equally often */
const even = (dist) => { let over = 1, best = 0.5, gap = 1; for (let k = 0; k < dist.length; k++) { over -= dist[k]; if (Math.abs(over - 0.5) < gap) { gap = Math.abs(over - 0.5); best = k + 0.5; } } return best; };
function calls(to, way, m, real, lines) {
  const one = (k, dist, x) => { if (x === null) return; const r = F.overUnder(dist, lines[k]), over = r.over >= r.under; call(to[way][k], over ? r.over : r.under, x > lines[k] === over); };
  one(0, m.totalDist, real.h + real.a); one(1, F.firstPeriod(m), real.p1); one(2, m.pH, real.h); one(3, m.pA, real.a); if (real.fh === real.fa) return;
  const home = m.pHomeWin >= m.pAwayWin; call(to[way][4], home ? m.pHomeWin : m.pAwayWin, real.fh > real.fa === home);
  for (const l of [-1.5, 1.5]) { const r = F.handicap(m, l), a = r.a >= r.b; call(to[way][5], a ? r.a : r.b, real.fh - real.fa + l > 0 === a); }
}

/* the app's lists for a game: goals for and against of the last games of both teams in this competition, their games on the same side, and the last five
   games against each other */
export function inputs(A, B, met) {
  const take = (l, k) => l.slice(0, LONG).map((x) => x[k]), ten = (l, w, i) => { const v = l.slice(0, 10).filter((x) => x.p).map((x) => x.p[w][i]); return v; };
  const inp = { aFTScored: take(A.all, "f"), aFTAllowed: take(A.all, "g"), bFTScored: take(B.all, "f"), bFTAllowed: take(B.all, "g"), aFTScoredHome: take(A.home, "f"), aFTAllowedHome: take(A.home, "g"), bFTScoredAway: take(B.away, "f"), bFTAllowedAway: take(B.away, "g") };
  if (met.length >= 2) { inp.aFTH2H = met.slice(0, 5).map((x) => x.a); inp.bFTH2H = met.slice(0, 5).map((x) => x.b); }
  for (let i = 0; i < 3; i++) { const q = "Q" + (i + 1); inp["a" + q + "Scored"] = ten(A.all, 0, i); inp["a" + q + "Allowed"] = ten(A.all, 1, i); inp["b" + q + "Scored"] = ten(B.all, 0, i); inp["b" + q + "Allowed"] = ten(B.all, 1, i); }
  return inp;
}
const none = { all: [], home: [], away: [] };
/* one competition, game by game in order of time. each(t) is called for every judged game */
export function replay(file, each, ways = WAYS) {
  const rows = file.games, W = ways.length, P = prepare(file), R = follow(P), board = scoreboard(K, W), made = [0, 2].map(() => MARKETS.map(newCalls)), out = { games: rows.length, judged: 0, full: 0, first: 0, last: 0, neutral: 0, cells: board.cells, calls: [[made[0], made[1]], [0, 2].map(() => MARKETS.map(newCalls))] };
  const teams = new Map(), pairs = new Map(), season = new Map(), get = (m, k, f) => m.get(k) || (m.set(k, f()), m.get(k)), key = (g) => Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3]), loss = new Float64Array(K * W), miss = new Float64Array(K * W); let known = 0;
  const learn = (g) => {
    const p = g[10] ? [g[10], g[11]] : null, A = get(teams, g[2], () => ({ all: [], home: [], away: [] })), B = get(teams, g[3], () => ({ all: [], home: [], away: [] })), a = { f: g[4], g: g[5], p }, b = { f: g[5], g: g[4], p: p && [p[1], p[0]] };
    for (const l of [A.all, A.home]) { l.unshift(a); if (l.length > LONG) l.pop(); } for (const l of [B.all, B.away]) { l.unshift(b); if (l.length > LONG) l.pop(); }
    get(pairs, key(g), () => []).unshift(g); const s = get(season, g[9], () => ({ rows: [], at: -1, base: null })); s.rows.push({ h: g[2], a: g[3], hg: g[4], ag: g[5], p: p && p[0].map((x, i) => x + p[1][i]) });
  };
  for (let n = 0; n < rows.length; n++) {
    const g = rows[n]; while (known < rows.length && rows[known][1] + P.wait <= g[1]) learn(rows[known++]);
    const A = teams.get(g[2]) || none, B = teams.get(g[3]) || none, rated = R.until(g[1]); if (A.all.length < F.MIN_GAMES || B.all.length < F.MIN_GAMES || !rated) continue;
    const s = season.get(g[9]); if (s && s.at !== s.rows.length) { s.base = F.league(s.rows); s.at = s.rows.length; } const base = s ? s.base : null;
    const met = (pairs.get(key(g)) || []).slice(0, 10).map((x) => (x[2] === g[2] ? { a: x[4], b: x[5] } : { a: x[5], b: x[4] })), inp = inputs(A, B, met), neutral = !!(g[8] & 1), rate = R.rate(P.rows[n]), live = F.build(inp, base, { neutral });
    const share = rate.p, lam = [Math.max(0.25, (rate.t + rate.d) / 2), Math.max(0.25, (rate.t - rate.d) / 2)], b0 = base || { home: (R.T.base + R.D.base) / 2, away: (R.T.base - R.D.base) / 2 }, mid = (b0.home + b0.away) / 2, plain = F.results(neutral ? mid : b0.home, neutral ? mid : b0.away, 0, LIVE.tilt, share);
    const real = { h: g[4], a: g[5], fh: g[6], fa: g[7], p1: g[10] ? g[10][0] + g[11][0] : null }, own = F.rated(rate), long = F.build(inp, base, { neutral, cfg: FALL }), mix = (w) => F.rated(Object.assign({}, rate, { t: (1 - w) * rate.t + w * (long.lamH + long.lamA), d: (1 - w) * rate.d + w * (long.lamH - long.lamA) })), plainOwn = F.results(lam[0], lam[1], 0, LIVE.tilt, share), wide = (m) => F.scores(m.lamH + m.lamA, m.lamH - m.lamA, share), block = g[1] >= LATER_FROM ? 1 : 0;
    for (let w = 0; w < W; w++) judge(w === 0 ? live : w === 1 ? plain : w === 2 ? own : w === 3 ? mix(0.5) : w === 4 ? mix(0.25) : w === 5 ? plainOwn : w === 6 ? wide(live) : w === 7 ? wide(long) : w === 8 ? F.rated(Object.assign({}, rate, { lv: 1 })) : F.build(inp, base, { neutral, cfg: ways[w].cfg }), real, loss, miss, w, W);
    board.add(Math.floor(g[1] / (7 * DAY)), block, loss, miss); out.judged++; if (A.all.length >= 10 && B.all.length >= 10) out.full++; if (neutral) out.neutral++; out.first = out.first || g[1]; out.last = g[1];
    const lines = [even(plain.totalDist), even(F.firstPeriod(plain)), even(plain.pH), even(plain.pA)]; calls(out.calls[block], 0, live, real, lines); calls(out.calls[block], 1, own, real, lines);
    if (each) each({ g, live, own, rate, base, inp, real, neutral, lines, block });
  }
  board.done(); return out;
}
