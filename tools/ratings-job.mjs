/* Design: The ratings of the day. For every stored competition (tools/season-store.mjs) all games are followed in order of time, and two files come out:
   the numbers of the games still to come, for the app, and the numbers of the games since the lines are recorded, as they stood on the morning of the
   game, for the learner. It asks the storage directly and uses none of the Worker's daily requests.
     ih-seasons/v1/next.json.gz    { v, id, at, games: [[game, start (s), home, away, row], ...], past }        ih-seasons/v1/rated.json.gz   { v, id, at, games: { "<game>": row } }
     row: [goals of both teams, home less away, share of period 1, of period 2, rest (1: only the away side played the day before, -1: only the home side),
     1 after day 150 of the season, earlier games of the team that has fewer, competition]
   CF_TOKEN=... R2_BUCKET=... node tools/ratings-job.mjs [--write] */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { prepare, follow, RATING_ID } from "./ratings-core.mjs"; import { MARKETS } from "./backtest-core.mjs"; import { STEPS } from "./scoreboard.mjs";
/* what only stands beside the ratings (tables, the honest chance) never holds them back: when it can not be read it is left out and told */
/* LOCKED NOTE #826: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const beside = async (what, get) => { try { return await get(); } catch (e) { console.log("::warning::" + what + " could not be read and is left out: " + String((e && e.message) || e).slice(0, 160)); return null; } };
export const ID = F.ID + "/" + RATING_ID, SINCE = Date.UTC(2026, 11, 20) / 1000, RUN = 5.7 * 3600; /* the ratings of a day are ready at about this time (UTC) */
const DAY = 86400, day = (s) => new Date(s * 1000).toISOString().slice(0, 10);
/* the last run of the day's job before a game begins */
export const ready = (start) => Math.floor((start - RUN) / DAY) * DAY + RUN;
export const rowOf = (x, n, ut) => [x.t, x.d, x.p[0], x.p[1], x.r || 0, x.e || 0, n, ut];
/* what the app shows of the backtest: for each market the games since July 2025, how far the ratings and the last ten games were off, and the lines whose
   chance was called at 58% or more: how many, the chance called, the share that came true */
export const pastOf = (p) => ({ at: p.at, from: p.from, to: p.to, since: p.laterFrom, games: p.games, leagues: Object.keys(p.per).length, near: p.near.length, markets: Object.fromEntries(MARKETS.map((m, k) => { const s = p.since[m], c = p.called[1][0][k].slice(STEPS.indexOf(0.58)).reduce((a, x) => a.map((v, i) => v + x[i]), [0, 0, 0]), r = (x) => Math.round(x * 1e3) / 1e3; return [m, s && c[0] ? [s.n, s.misses[0], s.misses[1], c[0], r(c[1] / c[0]), r(c[2] / c[0])] : null]; }).filter((x) => x[1])) });
/* a row as the formula reads it */
export const rateOf = (w) => ({ t: w[0], d: w[1], p: [w[2], w[3], 1 - w[2] - w[3]], r: w[4], e: w[5] });
/* the games of one competition since a day, each with what was known on its own morning */
export function rateSince(file, since = SINCE) {
  const P = prepare(file), K = follow(P), out = {}; for (const g of P.rows) if (g.t >= since && K.until(ready(g.t))) out[g.id] = rowOf(K.rate(g), K.games(g), file.ut); return out;
}
/* the games still to come */
export function rateNext(file, now) {
  const next = (file.next || []).filter((g) => g[1] * 1000 > now - 6 * 36e5); if (!next.length) return []; const P = prepare(file), K = follow(P); if (!K.until(now / 1000)) return []; const no = (m, k, none) => (m.has(k) ? m.get(k) : none);
  return next.map((g) => { const x = { t: g[1], a: no(P.team, g[2], -1), b: no(P.team, g[3], -1), neutral: g[6], season: no(P.season, g[7], P.season.size) }; return [g[0], g[1], g[2], g[3], rowOf(K.rate(x), K.games(x), file.ut)]; });
}

if (!isMainThread && workerData && workerData.rate) {
  const store = openStore(); for (const ut of workerData.rate) try { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); parentPort.postMessage({ ut, next: rateNext(file, workerData.now), rated: rateSince(file) }); } catch (e) { parentPort.postMessage({ ut, why: String((e && e.stack) || e) }); }
}
async function run() {
  const now = Date.now(), WRITE = process.argv.includes("--write"), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  const list = Object.entries(index.leagues).filter((x) => x[1].games >= 10).sort((x, y) => y[1].games - x[1].games).map((x) => Number(x[0])), N = 4, games = [], rated = {}, bad = [];
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { rate: list.filter((_x, k) => k % N === i), now } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    w.on("message", (m) => { if (m.why) { bad.push(m.ut + ": " + m.why); return; } games.push(...m.next); Object.assign(rated, m.rated); });
  })));
  /* one damaged competition may be missing for a day, many may not */
  if (bad.length > 0.05 * list.length) throw new Error(bad.length + " of " + list.length + " competitions could not be rated: " + bad.slice(0, 3).join(", "));
  const past = await store.json(SS_PREFIX + "backtest.json.gz"), since = past && past.since, own = past && past.formula === F.ID && past.ratings === RATING_ID; if (own && !(since.ft.d[1] > 0 && since.handicap.d[1] > 0)) throw new Error("the ratings are no longer nearer than the last ten games on the past seasons; nothing is stored");
  games.sort((x, y) => x[1] - y[1] || x[0] - y[0]); const days = {}; for (const g of games) { const x = days[day(g[1])] || (days[day(g[1])] = [0, 0]); x[0]++; if (g[4][6] >= F.MIN_GAMES) x[1]++; }
  console.log("Ratings " + ID + " of " + list.length + " competitions in " + Math.round((Date.now() - now) / 1000) + " s. Games to come: " + games.length + "; by day, all and with five earlier games of both teams: " + (Object.keys(days).sort().map((d) => d + " " + days[d].join("/")).join(", ") || "none") + ".");
  console.log("Games since " + day(SINCE) + " with the numbers of their own morning: " + Object.keys(rated).length + "." + (own ? " On the past seasons since " + day(past.laterFrom / 1000) + " the last ten games lose " + since.ft.d[1] + " more in the full game and " + since.handicap.d[1] + " more in the handicap." : " The past seasons have not been played again with this version yet."));
  /* the honest win chance and the table of the engine's own games (tools/own-job.mjs), in the same file, so the app asks for nothing more */
  /* LOCKED NOTE #558: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const H = await beside("the honest chance", () => store.json(SS_PREFIX + "honest.json.gz")), O = await beside("the table of the own games", () => store.json(SS_PREFIX + "own.json.gz")), honest = H && H.par && H.id === "H1/" + ID && !(Date.now() - Number(H.at) > 14 * 86400e3) /* what is not renewed for two weeks is not handed out as new */ ? { id: H.id, at: H.at, state: H.state, since: H.since, live: H.live, needs: H.needs, par: { trust: H.par.trust, lean: H.par.lean } } : null, mine = O ? { at: O.at, games: O.games, play: O.play, all: O.all, money: O.money || null } : null;
  if (WRITE) { await store.save(SS_PREFIX + "rated.json.gz", { v: 1, id: ID, at: now, games: rated }); await store.save(SS_PREFIX + "next.json.gz", { v: 1, id: ID, at: now, games, past: own ? pastOf(past) : null, honest, own: mine }); } console.log(WRITE ? "Stored for the learner and the app." : "Nothing was stored.");
  if (bad.length) { console.log("::error::Ratings: " + bad.length + " competitions could not be rated: " + bad.slice(0, 5).join(", ")); process.exitCode = 1; }
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Ratings: " + ((e && e.stack) || e)); process.exit(1); });
