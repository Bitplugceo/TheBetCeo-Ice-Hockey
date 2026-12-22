/* Design: How do results spread around the ratings? For every stored game the expected goals of both sides give a chance for every score. Here those chances
   stand beside what happened: how often a game is level after regular time or decided by one, two or three goals, how the total falls, who wins after a
   draw. A few ways to shape the chances are judged on the same games. It only reads. CF_TOKEN=... R2_BUCKET=... node tools/ratings-shape.mjs */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, follow, DAY } from "./ratings-core.mjs";
const M = 16, G = 13, z = (n) => new Float64Array(n), low = (p) => Math.log(Math.max(1e-12, p));
/* the split of a total between both sides: a binomial whose share itself varies (k: how sure it is, 0 = plain) */
const lg = (() => { const t = [0, 0]; for (let i = 2; i < 200; i++) t[i] = t[i - 1] + Math.log(i - 1); return (n) => t[n]; })(), choose = (n, k) => lg(n + 1) - lg(k + 1) - lg(n - k + 1);
const split = (n, h, p, k) => { if (!k) return choose(n, h) + h * Math.log(p) + (n - h) * Math.log(1 - p); let s = choose(n, h); for (let i = 0; i < h; i++) s += Math.log(p * k + i); for (let i = 0; i < n - h; i++) s += Math.log((1 - p) * k + i); for (let i = 0; i < n; i++) s -= Math.log(k + i); return s; };
export const KAPPA = [0, 400, 200, 120, 80, 50, 30], FACT = { d2: 0.054, rest: 0.3, slope: 1.03 };
export function shape(file) {
  const P = prepare(file), R = follow(P), one = () => ({ n: 0, diff: z(2 * M + 1), diffX: z(2 * M + 1), tot: z(2 * M + 1), totX: z(2 * M + 1), fav: z(G), favX: z(G), p1: z(12), p1X: z(12), kap: z(KAPPA.length), team: z(KAPPA.length), ot: Array.from({ length: 10 }, () => [0, 0, 0]) }), out = [one(), one()], last = new Map(), count = new Map(); let known = 0;
  P.rows.forEach((g, i) => { g.raw = file.games[i]; });
  for (const g of P.rows) {
    while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) { const x = P.rows[known++]; for (const i of [x.a, x.b]) { last.set(i, x.t); count.set(i, (count.get(i) || 0) + 1); } }
    if (!R.until(g.t) || !((count.get(g.a) || 0) >= 5 && (count.get(g.b) || 0) >= 5)) continue;
    const r = R.rate(g), tired = (i) => (Math.round((g.t - last.get(i)) / DAY) - 1 <= 0 ? 1 : 0), d = FACT.slope * r.d + FACT.rest * (tired(g.b) - tired(g.a)), t = r.t + FACT.d2 * r.d * r.d, lh = Math.max(0.25, (t + d) / 2), la = Math.max(0.25, (t - d) / 2), p = lh / (lh + la), o = out[g.t >= LATER_FROM ? 1 : 0], [h, a] = [g.raw[4], g.raw[5]], pT = F.pmf(lh + la, 0, 2 * M);
    o.n++; o.diff[Math.max(0, Math.min(2 * M, M + h - a))]++; o.tot[Math.min(2 * M, h + a)]++; const side = p >= 0.5 ? 1 : -1; o.fav[Math.max(0, Math.min(G - 1, 6 + side * (h - a)))]++;
    const pH = F.pmf(lh, 0, M), pA = F.pmf(la, 0, M); for (let i = 0; i <= M; i++) for (let j = 0; j <= M; j++) { const q = pH[i] * pA[j]; o.diffX[M + i - j] += q; o.favX[Math.max(0, Math.min(G - 1, 6 + side * (i - j)))] += q; } pT.forEach((q, i) => { o.totX[i] += q; });
    if (g.raw[10]) { const x = g.raw[10][0] + g.raw[11][0]; o.p1[Math.min(11, x)]++; F.pmf((lh + la) * r.p[0], 0, 11).forEach((q, i) => { o.p1X[i] += q; }); }
    /* the chance of the score itself under each way to split the total */
    KAPPA.forEach((k, i) => { o.kap[i] -= low(pT[Math.min(2 * M, h + a)]) + split(h + a, h, p, k); });
    if (h === a && g.raw[6] !== g.raw[7]) { const b = o.ot[Math.min(9, Math.floor(p * 10))]; b[0]++; b[1] += p; b[2] += g.raw[6] > g.raw[7] ? 1 : 0; }
  }
  return out;
}
const join = (a, b) => { for (const k of Object.keys(a)) if (typeof a[k] === "number") a[k] += b[k]; else a[k].forEach((v, i) => { if (typeof v === "number") a[k][i] += b[k][i]; else v.forEach((_x, j) => { v[j] += b[k][i][j]; }); }); return a; };
if (!isMainThread && workerData && workerData.shape) { const store = openStore(); for (const ut of workerData.shape) parentPort.postMessage(shape(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"))); }
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), T = 4; let sum = null;
  await Promise.all(Array.from({ length: T }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { shape: list.filter((_x, k) => k % T === i) } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done())); w.on("message", (m) => { if (sum) m.forEach((b, x) => join(sum[x], b)); else sum = m; }); })));
  const pc = (x, n) => (100 * x / n).toFixed(2); sum.forEach((o, b) => {
    console.log((b ? "SINCE" : "BEFORE") + " " + new Date(LATER_FROM * 1000).toISOString().slice(0, 10) + ": " + o.n + " games"); const line = (name, got, want, from, lab) => console.log("  " + name + ": " + Array.from(got).map((x, i) => (want[i] > 0.002 * o.n ? lab(i) + " " + pc(x, o.n) + "% (called " + pc(want[i], o.n) + ")" : "")).filter(Boolean).join(", "));
    line("favourite's margin after regular time", o.fav, o.favX, 6, (i) => i - 6); line("home less away", o.diff, o.diffX, M, (i) => i - M); line("total", o.tot, o.totX, 0, (i) => i); line("first period", o.p1, o.p1X, 0, (i) => i);
    console.log("  loss of the exact score by how sure the split is: " + KAPPA.map((k, i) => k + ": " + (o.kap[i] / o.n).toFixed(4)).join(", ")); console.log("  after a draw, home side's share of the goals and how often it won: " + o.ot.filter((x) => x[0] > 20).map((x) => (100 * x[1] / x[0]).toFixed(1) + "% -> " + (100 * x[2] / x[0]).toFixed(1) + "% (" + x[0] + ")").join(", "));
  });
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Shape: " + ((e && e.stack) || e)); process.exit(1); });
