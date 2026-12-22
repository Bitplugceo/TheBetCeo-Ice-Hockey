/* Design: A bench for the team ratings. It follows the total and the margin of all stored games with many settings at the same time and prints how far
   each was from the results (squared, because that shows small differences best): on the seasons on which a setting is chosen, and on the later ones.
   Then it lets groups of the best settings work together. It only reads. CF_TOKEN=... R2_BUCKET=... node tools/ratings-bench.mjs */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, track, RATING, TOTAL, MARGIN } from "./ratings-core.mjs";
const all = (...lists) => lists.reduce((a, l) => a.flatMap((x) => l.map((y) => [...x, y])), [[]]);
export const TRY = [
  all([0.015, 0.02, 0.03, 0.045], [400, 800, 1600, 4000], [0.6, 0.7, 0.85, 1], [1]).concat(all([0.03], [1600], [0.7], [0, 5, 6])),
  all([0.15, 0.25, 0.4, 0.7], [800, 1600, 4000], [0.7, 0.85, 1], [0]).concat(all([0.15], [1600], [0.85], [1, 2, 3, 4])),
];
/* the league's level: 0 as in use, then slower and faster ones */
const HOW = [[{}, { level: 0, levelNew: 0.005 }, { level: 2e-4, levelNew: 0.02 }, { level: 5e-5, levelNew: 0.1 }, { level: 5e-4, levelNew: 0.1 }, { level: 0, levelNew: 0.001 }, { level: 2e-5, levelNew: 0.005 }], [{}, { known: 0 }, { level: 1e-5, levelNew: 0 }, { level: 0, levelNew: 0.002 }, { level: 5e-5, levelNew: 0.002 }]];
const cfg = (stat, x) => Object.assign({}, RATING[stat][0], { spread: x[0], fade: x[1], keep: x[2] }, HOW[stat][x[3]]);
export function bench(file, sets) {
  const P = prepare(file), n = P.team.size, count = new Int32Array(n), T = sets.map((l, s) => l.map((c) => track(n, s, c))), out = [TOTAL, MARGIN].map((s) => [0, 1].map(() => ({ n: 0, e: new Float64Array(sets[s].length), plain: 0, x: null }))); let known = 0;
  for (const g of P.rows) {
    for (; known < P.rows.length && P.rows[known].t + P.wait <= g.t; known++) { const x = P.rows[known]; for (const s of [TOTAL, MARGIN]) for (const t of T[s]) t.learn(x); count[x.a]++; count[x.b]++; }
    if (Math.min(count[g.a], count[g.b]) < 5) continue; const b = g.t >= LATER_FROM ? 1 : 0;
    for (const s of [TOTAL, MARGIN]) { const o = out[s][b]; o.n++; T[s].forEach((t, i) => { const e = g.y[s] - t.before(g).y; o.e[i] += e * e; }); const e = g.y[s] - (s === MARGIN && g.neutral ? 0 : T[s][0].base); o.plain += e * e; }
  }
  return out;
}
if (!isMainThread && workerData && workerData.bench) { const store = openStore(), sets = TRY.map((l, s) => l.map((x) => cfg(s, x))); for (const ut of workerData.bench) parentPort.postMessage({ ut, out: bench(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), sets) }); }
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, sum = [0, 1].map((s) => [0, 1].map(() => ({ n: 0, plain: 0, e: new Float64Array(TRY[s].length) })));
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    w.on("message", (m) => { for (const s of [0, 1]) for (const b of [0, 1]) { const o = m.out[s][b], t = sum[s][b]; t.n += o.n; t.plain += o.plain; o.e.forEach((x, k) => { t.e[k] += x; }); } }); })));
  for (const s of [0, 1]) {
    const [a, b] = sum[s], f = (x) => x.toFixed(4); console.log((s ? "MARGIN" : "TOTAL") + ": squared miss before (" + a.n + " games) and since (" + b.n + "); the league's average alone " + f(a.plain / a.n) + " and " + f(b.plain / b.n));
    TRY[s].map((x, i) => [x, a.e[i] / a.n, b.e[i] / b.n]).sort((x, y) => x[1] - y[1]).filter((_x, i, l) => i < 45 || i > l.length - 4).forEach(([x, p, q]) => console.log("  spread " + x[0] + ", fade " + x[1] + ", keep " + x[2] + ", level " + JSON.stringify(HOW[s][x[3]]) + ": " + f(p) + " " + f(q)));
  }
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Bench: " + ((e && e.stack) || e)); process.exit(1); });
