/* Design: The backtest of every setting for ice hockey (tools/settings-core.mjs, tools/settings-run.mjs): brings in the stored past seasons, the ratings that play in the app, its older
   formula from the last ten games, and the NHL lines that are stored. It only reads; the log shows totals.  CF_TOKEN=... CF_ACC=... R2_BUCKET=... node tools/settings-job.mjs */
import fs from "fs"; import { fileURLToPath } from "url"; import { SS_PREFIX } from "./season-store.mjs"; import { replay, LATER_FROM, WAYS } from "./backtest-core.mjs"; import { prepare } from "./ratings-core.mjs"; import { joinGames, flipped } from "./past-lines.mjs"; import { NHL, KEY, clean } from "./past-lines-job.mjs"; import { thread, main, isMainThread, workerData } from "./settings-run.mjs";
const pair = (h, a) => [h + a, h - a], p1 = (m) => m.p1 || (m.lamH + m.lamA) * m.share[0]; export const PARTS = ["regular time", "1st period"];
/* LOCKED NOTE #355: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function bring(file, had) {
  /* a league whose periods are hardly known has no first period to judge; elsewhere the few games without one are left out */
  const known = file.games.filter((g) => g[10]).length, all = known === file.games.length, some = known > 0.9 * file.games.length; if (!all && some) file = Object.assign({}, file, { games: file.games.filter((g) => g[10]) });
  const P = prepare(file), said = new Map(), J = had ? joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])) : null, over = []; let more = 0, n = 100, done = 0;
  replay(file, (t) => { const f = (m) => [pair(m.lamH, m.lamA), [p1(m), NaN]]; said.set(t.g[0], [f(t.own), f(t.live)]); }, WAYS.slice(0, 2));
  const games = P.rows.map((p, i) => {
    const g = file.games[i], j = J && J.joined.get(p.id), l = j && had.games[j[0]], x = said.get(p.id); for (; done < over.length && over[done][0] + P.wait <= p.t; done++) { n++; more += (over[done][1] - more) / Math.min(n, 2000); } over.push([p.t, g[6] + g[7] - g[4] - g[5]]);
    let line = null; if (l) { const [last, first] = [clean(l[1]), clean(l[2], l[1])].map((y) => (j[1] ? flipped(y) : y)), T = (y) => (y && y[1] > 0 ? y[1] : null); line = { t: [T(first), T(last)], d: [null, null] }; }
    return { t: p.t, known: p.t + P.wait, a: p.a, b: p.b, neutral: p.neutral, y: [pair(g[4], g[5]), some ? pair(g[10][0], g[11][0]) : [NaN, NaN]], now: x ? x[0] : null, rate: x ? x[0] : null, old: x ? x[1] : null, final: pair(g[6], g[7]), extra: [more, 0], line };
  });
  return { key: file.ut, name: (file.country ? file.country + ", " : "") + file.name + " (" + file.ut + ")", games };
}
const load = async (store, ut) => { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); return file && bring(file, Number(ut) === NHL ? await store.json(KEY) : null); };
const plan = async (store) => { const index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]); return { list, parts: PARTS, valid: Date.UTC(2024, 6, 1) / 1000, later: LATER_FROM, groups: { NHL: [NHL] }, scale: 0.1, show: 60, detail: [NHL] }; };
if (!isMainThread && workerData && workerData.settings) await thread(load); else /* LOCKED NOTE #1579: fixed for good, do not review or change. See LOCKED-NOTES.md. */
if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(fileURLToPath(import.meta.url), plan).catch((e) => { console.log("::error::Settings: " + ((e && e.stack) || e)); process.exit(1); });
