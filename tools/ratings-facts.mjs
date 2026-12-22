/* Design: What do the ratings not see yet? For every stored game the ratings are taken as they stood before it, together with facts that were also known
   then: how long both teams had rested, how earlier games between the two went against the ratings, the form of the last games, how one-sided the game is.
   A straight-line fit on the seasons before July 2025 says how much each fact moves the total and the margin, and the games since say whether it helps.
   It only reads. CF_TOKEN=... R2_BUCKET=... node tools/ratings-facts.mjs */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, follow, DAY } from "./ratings-core.mjs";
export const FACTS = ["one", "one-sided (d2)", "level above average", "level2", "pair total", "pair margin", "form total", "form margin", "home rest 0", "home rest 1", "home rest 4+", "away rest 0", "away rest 1", "away rest 4+", "home games in 7 days", "away games in 7 days", "neutral", "season first 30 days", "season after 150 days", "home extra time last game", "away extra time last game", "margin (d)"], N = FACTS.length;
/* sums for a least-squares fit: X'X, X'y, y'y */
export const newFit = () => ({ n: 0, xx: new Float64Array(N * N), xy: new Float64Array(N), yy: 0 });
export function addRow(f, x, y) { f.n++; f.yy += y * y; for (let i = 0; i < N; i++) { if (!x[i]) continue; f.xy[i] += x[i] * y; for (let j = 0; j < N; j++) f.xx[i * N + j] += x[i] * x[j]; } }
export function addFit(a, b) { a.n += b.n; a.yy += b.yy; b.xx.forEach((v, i) => { a.xx[i] += v; }); b.xy.forEach((v, i) => { a.xy[i] += v; }); return a; }
/* the fit on some of the facts: weights and their uncertainty */
export function solve(f, use, ridge = 1e-6) {
  const k = use.length, A = use.map((i, r) => [...use.map((j, c) => f.xx[i * N + j] + (r === c ? ridge * f.n : 0)), ...use.map((_j, c) => (r === c ? 1 : 0))]);
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; if (!d) return null; for (let j = 0; j < 2 * k; j++) A[c][j] /= d; for (let r = 0; r < k; r++) if (r !== c) { const m = A[r][c]; if (m) for (let j = 0; j < 2 * k; j++) A[r][j] -= m * A[c][j]; } }
  const w = use.map((_i, r) => use.reduce((s, j, c) => s + A[r][k + c] * f.xy[j], 0)), left = f.yy - use.reduce((s, i, r) => s + w[r] * f.xy[i], 0), v = left / (f.n - k); return { w, se: use.map((_i, r) => Math.sqrt(Math.max(0, A[r][k + r] * v))) };
}
/* squared miss of a fit on some games */
export const missOf = (f, use, w) => { let s = f.yy; use.forEach((i, r) => { s -= 2 * w[r] * f.xy[i]; use.forEach((j, c) => { s += w[r] * w[c] * f.xx[i * N + j]; }); }); return s / f.n; };
export function collect(file) {
  const P = prepare(file), R = follow(P), out = [0, 1].map(() => [newFit(), newFit()]), teams = new Map(), pairs = new Map(), start = new Map(), get = (m, k) => m.get(k) || (m.set(k, []), m.get(k)), key = (g) => Math.min(g.a, g.b) + "/" + Math.max(g.a, g.b), pred = new Map(); let known = 0;
  P.rows.forEach((g, i) => { g.raw = file.games[i]; if (!start.has(g.season)) start.set(g.season, g.t); });
  const mean = (l, k) => (l.length ? l.reduce((a, x) => a + x[k], 0) / l.length : 0), learn = (g) => { const p = pred.get(g.id), e = p ? [g.y[0] - p[0], g.y[1] - p[1]] : [0, 0]; get(teams, g.a).unshift({ t: g.t, e0: e[0], e1: e[1], x: g.raw[8] & 2 }); get(teams, g.b).unshift({ t: g.t, e0: e[0], e1: -e[1], x: g.raw[8] & 2 }); if (p) get(pairs, key(g)).unshift({ a: g.a, e0: e[0], e1: e[1] }); };
  for (const g of P.rows) {
    while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) learn(P.rows[known++]);
    if (!R.until(g.t)) continue; const r = R.rate(g); pred.set(g.id, [r.t, r.d]); const A = teams.get(g.a) || [], B = teams.get(g.b) || []; if (A.length < 5 || B.length < 5) continue;
    const met = (pairs.get(key(g)) || []).slice(0, 8), m = met.length, pw = m / (m + 4), x = new Float64Array(N), rest = (l) => Math.round((g.t - l[0].t) / DAY) - 1, a = rest(A), b = rest(B), week = (l) => l.filter((y) => y.t > g.t - 7 * DAY).length, f = (l, k) => mean(l.slice(0, 5), k), days = (g.t - start.get(g.season)) / DAY, lev = r.t - R.T.base;
    x[0] = 1; x[1] = r.d * r.d; x[2] = lev; x[3] = lev * lev; x[4] = pw * mean(met, "e0"); x[5] = pw * (m ? met.reduce((s, y) => s + (y.a === g.a ? y.e1 : -y.e1), 0) / m : 0); x[6] = (f(A, "e0") + f(B, "e0")) / 2; x[7] = (f(A, "e1") - f(B, "e1")) / 2;
    x[8] = a <= 0; x[9] = a === 1; x[10] = a >= 4; x[11] = b <= 0; x[12] = b === 1; x[13] = b >= 4; x[14] = week(A); x[15] = week(B); x[16] = g.neutral; x[17] = days < 30; x[18] = days > 150; x[19] = A[0].x ? 1 : 0; x[20] = B[0].x ? 1 : 0; x[21] = r.d;
    const k = g.t >= LATER_FROM ? 1 : 0; addRow(out[k][0], x, g.y[0] - r.t); addRow(out[k][1], x, g.y[1] - r.d);
  }
  return out;
}
if (!isMainThread && workerData && workerData.facts) { const store = openStore(); for (const ut of workerData.facts) parentPort.postMessage(collect(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"))); }
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), T = 4, sum = [0, 1].map(() => [newFit(), newFit()]);
  await Promise.all(Array.from({ length: T }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { facts: list.filter((_x, k) => k % T === i) } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done())); w.on("message", (m) => m.forEach((b, x) => b.forEach((f, y) => addFit(sum[x][y], f)))); })));
  ["TOTAL", "MARGIN"].forEach((name, s) => {
    const a = sum[0][s], b = sum[1][s], all = FACTS.map((_f, i) => i).filter((i) => a.xx[i * N + i] > 0), whole = solve(a, all), base = [a.yy / a.n, b.yy / b.n]; console.log(name + ": squared miss of the ratings " + base.map((x) => x.toFixed(4)).join(" before | since ") + " (" + a.n + " and " + b.n + " games); with all facts " + missOf(a, all, whole.w).toFixed(4) + " | " + missOf(b, all, whole.w).toFixed(4));
    all.forEach((i, r) => { const one = i ? [0, i] : [0], o = solve(a, one), again = solve(b, one); console.log("  " + FACTS[i] + ": in the fit of all " + whole.w[r].toFixed(4) + " +-" + whole.se[r].toFixed(4) + "; alone " + o.w[o.w.length - 1].toFixed(4) + " +-" + o.se[o.w.length - 1].toFixed(4) + ", since " + again.w[again.w.length - 1].toFixed(4) + " +-" + again.se[again.w.length - 1].toFixed(4) + ", miss " + (missOf(a, one, o.w) - base[0]).toFixed(4) + " | " + (missOf(b, one, o.w) - base[1]).toFixed(4)); });
  });
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Facts: " + ((e && e.stack) || e)); process.exit(1); });
