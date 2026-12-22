/* Design: The backtest. Every stored past game (tools/season-store.mjs) is played again the way the app would have seen it that day (tools/backtest-core.mjs):
   with the live formula, with the league's average alone, with the team ratings, and with every setting that may be tried. A setting is chosen on the seasons
   before July 2025 and has to prove itself on the games since. It asks the storage directly, so it uses none of the Worker's daily requests.
   CF_TOKEN=... R2_BUCKET=... node tools/backtest-job.mjs [--write] */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { newCells, addCells, readCells, newCalls, addCalls, tellCalls } from "./scoreboard.mjs"; import { MARKETS, WAYS, LATER_FROM, replay } from "./backtest-core.mjs"; import { RATING_ID } from "./ratings-core.mjs";
const r4 = (x) => Math.round(x * 1e4) / 1e4, day = (s) => new Date(s * 1000).toISOString().slice(0, 10), M = MARKETS.length, S = WAYS.length, names = WAYS.map((w) => w.name), four = () => [0, 1].map(() => [0, 1].map(() => MARKETS.map(newCalls)));

/* the best way of the older seasons in each market, and what it did on the later ones; only settings of the formula (from), or the whole list */
export function choose(before, since, from = 0) {
  const out = {}; for (const m of MARKETS) if (before[m] && since[m]) { let b = 0; before[m].ways.forEach((x, i) => { if ((!i || i >= from) && x.loss < before[m].ways[b].loss) b = i; }); const p = before[m].ways[b], q = since[m].ways[b]; out[m] = { way: p.way, n1: before[m].n, d1: r4(p.d), se1: r4(p.se), n2: since[m].n, d2: r4(q.d), se2: r4(q.se) }; }
  return out;
}
if (!isMainThread && workerData && workerData.replay) { const store = openStore(); for (const ut of workerData.replay) try { parentPort.postMessage({ ut, r: replay(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz")) }); } catch (e) { parentPort.postMessage({ ut, why: String((e && e.stack) || e) }); } }

async function run() {
  const at = Date.now(), WRITE = process.argv.includes("--write"), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  const list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, all = newCells(M, S), called = four(), by = {}, bad = []; let games = 0, stored = 0, first = 1e12, last = 0;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { replay: list.filter((_x, k) => k % N === i) } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    w.on("message", (m) => { if (m.why) { bad.push(m.ut + ": " + m.why); return; } const { r } = m; by[m.ut] = r; addCells(all, r.cells); r.calls.forEach((b, x) => b.forEach((k, y) => k.forEach((c, z) => addCalls(called[x][y][z], c)))); games += r.judged; stored += r.games; if (r.judged) { first = Math.min(first, r.first); last = Math.max(last, r.last); } });
  })));
  if (bad.length) throw new Error("not replayed: " + bad.slice(0, 5).join(", ")); const before = readCells(all, MARKETS, names, [0]), since = readCells(all, MARKETS, names, [1]), whole = readCells(all, MARKETS, names); if (!whole.ft) throw new Error("no past game could be judged");
  console.log("Played " + games + " of " + stored + " stored games again (" + list.length + " competitions, " + day(first) + " to " + day(last) + ") in " + Math.round((Date.now() - at) / 1000) + " s. Formula " + F.ID + ", ratings " + RATING_ID + ".");
  console.log("Loss: smaller is better. Behind it the difference to the live formula and its uncertainty: chosen before " + day(LATER_FROM) + " | proved since.");
  for (const m of MARKETS) if (before[m] && since[m]) {
    const x = before[m], y = since[m]; console.log(m + ": " + x.n + " games before, " + y.n + " since; live formula loss " + x.ways[0].loss.toFixed(4) + " | " + y.ways[0].loss.toFixed(4) + ", miss " + x.ways[0].miss.toFixed(3) + " | " + y.ways[0].miss.toFixed(3));
    x.ways.map((w, i) => [w, y.ways[i]]).slice(1).sort((p, q) => p[0].d - q[0].d).forEach(([p, q]) => console.log("  " + p.way + ": " + p.d.toFixed(4) + " +-" + p.se.toFixed(4) + " | " + q.d.toFixed(4) + " +-" + q.se.toFixed(4) + ", miss " + p.miss.toFixed(3) + " | " + q.miss.toFixed(3)));
  }
  console.log("Called chance against what came true, at a plain line (games since " + day(LATER_FROM) + "):"); MARKETS.forEach((m, k) => ["live formula", "ratings"].forEach((w, i) => console.log("  " + m + ", " + w + ": " + tellCalls(called[1][i][k]))));
  console.log("By competition (full game, all years): games, live formula loss, then league average, ratings, half and half");
  for (const [ut, r] of Object.entries(by).sort((x, y) => y[1].judged - x[1].judged).slice(0, 40)) { const c = readCells(r.cells, MARKETS, names), l = index.leagues[ut]; if (c.ft && c.winner) console.log("  " + (l.country ? l.country + ", " : "") + l.title + " (" + ut + "): " + c.ft.n + ", total " + c.ft.ways[0].loss.toFixed(4) + " " + [1, 2, 3].map((i) => c.ft.ways[i].d.toFixed(4)).join(" ") + ", winner " + c.winner.ways[0].loss.toFixed(4) + " " + [1, 2, 3].map((i) => c.winner.ways[i].d.toFixed(4)).join(" ")); }
  const per = {}; for (const [ut, r] of Object.entries(by)) if (r.judged >= 100) { const c = readCells(r.cells, MARKETS, names); per[ut] = Object.fromEntries(MARKETS.filter((m) => c[m]).map((m) => [m, [c[m].n, r4(c[m].ways[0].loss), ...[1, 2, 3].map((i) => r4(c[m].ways[i].d))]])); }
  const tidy = (t) => Object.fromEntries(Object.entries(t).map(([m, x]) => [m, { n: x.n, loss: r4(x.ways[0].loss), miss: r4(x.ways[0].miss), d: x.ways.map((w) => r4(w.d)), se: x.ways.map((w) => r4(w.se)), misses: x.ways.map((w) => r4(w.miss)) }]));
  const res = { v: 1, at, formula: F.ID, ratings: RATING_ID, from: first * 1000, to: last * 1000, laterFrom: LATER_FROM * 1000, games, ways: names, before: tidy(before), since: tidy(since), best: choose(before, since), bestSetting: choose(before, since, 8), called, per };
  if (WRITE) await store.save(SS_PREFIX + "backtest.json.gz", res); console.log(WRITE ? "The result is stored." : "Nothing was stored.");
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Backtest: " + ((e && e.stack) || e)); process.exit(1); });
