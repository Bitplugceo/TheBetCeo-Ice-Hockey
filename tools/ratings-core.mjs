/* Design: Team ratings. Every team carries two numbers for each competition: how many goals its games have more or fewer than an average game of the league
   (total), and how many goals it is better or worse than an average team (margin), both in regular time. After every game both teams move toward what the
   game showed: far when little is known about them, little when much is known, and measured against the opponent they had. A number fades slowly toward the
   average with time and by a larger step between two seasons. The league's level, its home side and how far its teams lie apart are learnt from its own
   games. Nothing is taken from a game before it has ended. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
export const TOTAL = 0, MARGIN = 1, DAY = 86400;
/* a sport's own start: home side, how unsure it is (against the luck of one game), the luck of one game (variance) for total and margin, length of a game (s) */
export const SPORT = { home: 0.35, homeV: 0.03, levelV: 1, luck: [5.5, 6.5], game: 3 * 3600 };
/* spread: how far teams lie apart against the luck of one game (variance ratio, only the first guess); fade: days until a number has lost two thirds;
   keep: share kept over a new season; level/levelNew: how fast the league's level (or home side) moves per day and over a new season;
   known: games both teams must have played before the home side learns from them */
const LEVEL = { level: 0, levelNew: 0.005, known: 0 }, COURT = { level: 0, levelNew: 0, known: 10 }, memories = (list, x) => list.map(([spread, fade, keep]) => Object.assign({ spread, fade, keep }, x));
export const RATING = [memories([[0.045, 800, 0.85], [0.045, 400, 1], [0.03, 1600, 0.7]], LEVEL), memories([[0.15, 1600, 0.85], [0.25, 4000, 0.85], [0.15, 800, 1]], COURT)];
const add = (v) => v.reduce((x, y) => x + y, 0);

/* the games of one competition as plain numbers, in order of time */
export function prepare(file) {
  const team = new Map(), season = new Map(), no = (m, k) => (m.has(k) ? m.get(k) : (m.set(k, m.size), m.size - 1));
  const rows = file.games.map((g) => ({ id: g[0], t: g[1], a: no(team, g[2]), b: no(team, g[3]), neutral: g[8] & 1, season: no(season, g[9]), y: [g[4] + g[5], g[4] - g[5]], parts: g[10] ? g[10].map((x, i) => x + g[11][i]) : null }));
  /* a list that gives only the day of a game says midnight for all of them; then a game counts from the next day on */
  return { rows, team, season, wait: rows.filter((g) => g.t % DAY === 0).length > 0.6 * rows.length ? DAY : SPORT.game };
}
/* one of the two numbers for all teams of a competition, with one memory */
export function track(teams, stat, cfg = RATING[stat][0]) {
  const m = new Float64Array(teams), v = new Float64Array(teams), at = new Float64Array(teams), sid = new Int32Array(teams).fill(-1), played = new Int32Array(teams), sign = stat === MARGIN ? -1 : 1;
  const S = { base: 0, baseV: 0, baseAt: 0, baseSeason: -1, spread: cfg.spread, spreadN: 60, luck: 0, luckN: 0, games: 0 };
  const look = (i, t, s) => { const k = sid[i] < 0 ? 0 : Math.exp(-Math.max(0, t - at[i]) / DAY / cfg.fade) * (sid[i] === s ? 1 : cfg.keep); return { m: k * m[i], v: k * k * v[i] + S.spread * (1 - k * k) }; }, fresh = { m: 0, v: 0 };
  /* the number before a game; a team without a number of its own (-1) counts as average */
  S.before = (g) => { const A = g.a < 0 ? fresh : look(g.a, g.t, g.season), B = g.b < 0 ? fresh : look(g.b, g.t, g.season), base = stat === MARGIN && g.neutral ? 0 : S.base; return { y: base + A.m + sign * B.m, A, B, base }; };
  S.learn = (g) => {
    const y = g.y[stat];
    if (!S.games) { S.base = stat === MARGIN ? SPORT.home : y; S.baseV = stat === MARGIN ? SPORT.homeV : SPORT.levelV; S.luck = SPORT.luck[stat]; S.luckN = 30; S.baseAt = g.t; S.baseSeason = g.season; }
    S.baseV += Math.max(0, g.t - S.baseAt) / DAY * cfg.level + (g.season !== S.baseSeason ? cfg.levelNew : 0); S.baseAt = g.t; S.baseSeason = g.season;
    const x = S.before(g), known = stat === MARGIN && g.neutral || Math.min(played[g.a], played[g.b]) < cfg.known ? 0 : S.baseV, all = 1 + x.A.v + x.B.v + known, sd = Math.sqrt(S.luck * all), e = Math.max(-3 * sd, Math.min(3 * sd, y - x.y)), kA = x.A.v / all, kB = x.B.v / all;
    S.base += known / all * e; if (known) S.baseV -= known * known / all;
    m[g.a] = x.A.m + kA * e; v[g.a] = x.A.v * (1 - kA); m[g.b] = x.B.m + sign * kB * e; v[g.b] = x.B.v * (1 - kB);
    for (const i of [g.a, g.b]) { at[i] = Math.max(at[i], g.t); sid[i] = g.season; played[i]++; }
    S.luckN++; S.luck = Math.max(SPORT.luck[stat] / 10, S.luck + (e * e / all - S.luck) / Math.min(S.luckN, 1500)); S.games++;
    /* how far the teams of this league really lie apart */
    S.spreadN += 1; S.spread += ((m[g.a] ** 2 + m[g.b] ** 2) / 2 / S.luck + (v[g.a] + v[g.b]) / 2 - S.spread) / Math.min(S.spreadN, 1500);
  };
  return S;
}
/* Design: How long a team's strength lasts differs from league to league. So every competition runs several memories side by side, and each counts by how
   near it was in this competition so far. */
export function blend(teams, stat, list = RATING[stat]) {
  const all = list.map((cfg) => ({ S: track(teams, stat, cfg), miss: 0, w: 1 })), played = new Int32Array(teams), mix = (f) => { let a = 0, b = 0; for (const x of all) { a += x.w * f(x.S); b += x.w; } return a / b; };
  return {
    get base() { return mix((S) => S.base); }, get games() { return all[0].S.games; }, get luck() { return mix((S) => S.luck); }, before: (g) => ({ y: mix((S) => S.before(g).y) }),
    learn: (g) => {
      if (Math.min(played[g.a], played[g.b]) >= 5) {
        for (const x of all) { const cut = 3 * Math.sqrt(x.S.luck), e = Math.max(-cut, Math.min(cut, g.y[stat] - x.S.before(g).y)); x.miss += e * e; }
        const low = Math.min(...all.map((x) => x.miss)), luck = all[0].S.luck; for (const x of all) x.w = Math.exp((low - x.miss) / 2 / luck);
      }
      for (const x of all) x.S.learn(g); played[g.a]++; played[g.b]++;
    },
  };
}
/* how a competition's goals spread over the three periods; a few games of an average league stand at the start */
export function trackParts() {
  const S = { p: [0.315, 0.35, 0.335].map((x) => x * 150) }, KEEP = 0.999;
  S.learn = (g) => { if (g.parts) S.p = S.p.map((x, i) => x * KEEP + g.parts[i]); };
  S.now = () => { const all = add(S.p); return S.p.map((x) => x / all); }; return S;
}
/* Design: Some leagues have more level games than their goals say (the NHL 22.5% where 20.7% were expected), some fewer (women's leagues 12% for 14%). Every
   league learns its own share from its own games, starting at the usual one. now(): the factor for level games in the formula */
export function trackLevel() {
  const K = 200, S = { called: 0, level: 0 }; S.learn = (g, m) => { if (m) { S.called += m.pDraw; S.level += g.y[MARGIN] === 0 ? 1 : 0; } };
  S.now = () => Math.round(Math.pow((S.level + K) / (S.called + K), 1.25) * 1000) / 1000; return S;
}
/* the ratings of one competition moved on through time. until(t): takes in every game that had ended by then, true when there is enough to go by;
   rate(g, flip): the numbers of a game before it began, as the formula wants them (rated() in shared/ih-formula.js): t: goals of both teams, d: home less
   away, p: the share of each period, r: 1 when only the away side played the day before and -1 when only the home side did, e: 1 after day 150 of the
   season, lv: how often this league's games are level against the usual; flip: the first team is the away side */
export function follow(P, lists = RATING) {
  const n = P.team.size, T = blend(n, TOTAL, lists[TOTAL]), D = blend(n, MARGIN, lists[MARGIN]), S = trackParts(), r = (x, d) => Math.round(x * d) / d, K = { known: 0, T, D }, last = new Float64Array(n).fill(-1e12), start = new Map(), played = new Int32Array(n);
  K.level = trackLevel();
  K.until = (t) => { for (; K.known < P.rows.length && P.rows[K.known].t + P.wait <= t; K.known++) { const g = P.rows[K.known]; if (T.games >= 30) K.level.learn(g, F.rated(Object.assign(K.rate(g), { lv: 1 }))); T.learn(g); D.learn(g); S.learn(g); for (const i of [g.a, g.b]) { last[i] = Math.max(last[i], g.t); played[i]++; } if (!start.has(g.season)) start.set(g.season, g.t); } return T.games >= 10; };
  const tired = (i, t) => (i >= 0 && Math.round((t - last[i]) / DAY) <= 1 ? 1 : 0), count = (i) => (i < 0 ? 0 : played[i]);
  K.rate = (g, flip) => { const side = flip ? -1 : 1, rest = side * (tired(g.b, g.t) - tired(g.a, g.t)), out = { t: r(T.before(g).y, 1000), d: r(side * D.before(g).y, 1000), p: S.now().map((x) => r(x, 1e4)) }; if (rest) out.r = rest; if (start.has(g.season) && (g.t - start.get(g.season)) / DAY > 150) out.e = 1; const lv = K.level.now(); if (lv !== 1) out.lv = lv; return out; };
  K.games = (g) => Math.min(count(g.a), count(g.b)); return K;
}
export const RATING_ID = F.codeId([RATING, SPORT, prepare, track, blend, trackParts, trackLevel, follow]);
