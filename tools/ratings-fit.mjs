/* Design: The numbers of the rated formula, fitted. Every stored game carries its ratings as they stood before it and the facts known then; from them a
   chance for every score of regular time is made (how the goals split, how often each difference happens). Four threads hold the games, the main one
   tries values and keeps what gives the real scores of the seasons before July 2025 the highest chance. The games since say whether it holds.
   It only reads. CF_TOKEN=... R2_BUCKET=... node tools/ratings-fit.mjs */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, follow, DAY } from "./ratings-core.mjs";
export const W = 14, TOP = 22; /* numbers per game; goals counted up to 22 */
export function rowsOf(file, no) {
  const P = prepare(file), R = follow(P), out = [], last = new Map(), count = new Map(), pairs = new Map(), start = new Map(), pred = new Map(), key = (g) => Math.min(g.a, g.b) + "/" + Math.max(g.a, g.b); let known = 0;
  P.rows.forEach((g, i) => { g.raw = file.games[i]; if (!start.has(g.season)) start.set(g.season, g.t); });
  for (const g of P.rows) {
    while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) { const x = P.rows[known++], p = pred.get(x.id); for (const i of [x.a, x.b]) { last.set(i, x.t); count.set(i, (count.get(i) || 0) + 1); } if (p !== undefined) { const l = pairs.get(key(x)) || []; l.unshift(x.y[0] - p); if (l.length > 8) l.pop(); pairs.set(key(x), l); } }
    if (!R.until(g.t)) continue; const r = R.rate(g); pred.set(g.id, r.t); if (!((count.get(g.a) || 0) >= 5 && (count.get(g.b) || 0) >= 5)) continue;
    const met = pairs.get(key(g)) || [], tired = (i) => (Math.round((g.t - last.get(i)) / DAY) - 1 <= 0 ? 1 : 0), w = g.raw;
    out.push(w[4], w[5], w[6], w[7], w[10] ? w[10][0] + w[11][0] : -1, r.t, r.d, tired(g.b) - tired(g.a), met.length ? met.reduce((a, b) => a + b, 0) / (met.length + 4) : 0, (g.t - start.get(g.season)) / DAY > 150 ? 1 : 0, r.p[0], g.t >= LATER_FROM ? 1 : 0, no, g.neutral);
  }
  return Float64Array.from(out);
}
/* the expected goals of a game under the values v */
export const goals = (R, i, v) => { const t0 = R[i + 5], d0 = R[i + 6]; return [Math.max(0.6, v.level * t0 + v.big * d0 * d0 + v.pair * R[i + 8] + v.late * R[i + 9]), v.slope * d0 + v.rest * R[i + 7]]; };
const pois = new Float64Array(TOP + 1), first = new Float64Array(TOP + 1);
/* the chance of the score and what all scores add up to; each: called for every score with its weight */
export function scoreOf(t, d, v, h, a, each) {
  let p = 0.5 + d / (2 * t); p = Math.max(0.04, Math.min(0.96, p)); const k = v.k, pk = p * k, qk = (1 - p) * k; let all = 0, got = 0; pois[0] = Math.exp(-t); first[0] = 1; for (let n = 1; n <= TOP; n++) { pois[n] = pois[n - 1] * t / n; first[n] = first[n - 1] * (qk + n - 1) / (k + n - 1); }
  for (let n = 0; n <= TOP; n++) { let b = first[n]; for (let i = 0; i <= n; i++) { const m = Math.abs(2 * i - n), c = m < v.by.length ? v.by[m] : 1, x = pois[n] * b * c; all += x; if (i === h && n - i === a) got = x; if (each) each(i, n - i, x); b *= (n - i) / (i + 1) * (pk + i) / (qk + n - i - 1); } }
  return got / all;
}
export function lossOf(R, v, out) {
  for (let i = 0; i < R.length; i += W) { const b = R[i + 11], [t, d] = goals(R, i, v); out[b * 4]++; out[b * 4 + 1] -= Math.log(Math.max(1e-12, scoreOf(t, d, v, R[i], R[i + 1]))); if (R[i] === R[i + 1] && R[i + 2] !== R[i + 3]) { const w = Math.max(0.02, Math.min(0.98, 0.5 + v.otHome + v.tilt * d / (2 * t))); out[b * 4 + 2]++; out[b * 4 + 3] -= Math.log(R[i + 2] > R[i + 3] ? w : 1 - w); } }
  return out;
}
/* called beside real: level games, differences, totals, over 5.5, first period, by block; and level games by league */
export function table(R, v, leagues) {
  const o = [0, 1].map(() => ({ n: 0, abs: new Float64Array(16), tot: new Float64Array(32), fav: new Float64Array(26), p1: new Float64Array(16), sq: new Float64Array(4) })), lg = new Float64Array(3 * leagues);
  for (let i = 0; i < R.length; i += W) {
    const [t, d] = goals(R, i, v), h = R[i], a = R[i + 1], x = o[R[i + 11]], abs = new Float64Array(8), tot = new Float64Array(16), fav = new Float64Array(13), side = d >= 0 ? 1 : -1; let all = 0, mt = 0, md = 0;
    scoreOf(t, d, v, h, a, (p, q, w) => { all += w; mt += w * (p + q); md += w * (p - q); abs[Math.min(7, Math.abs(p - q))] += w; tot[Math.min(15, p + q)] += w; fav[Math.max(0, Math.min(12, 6 + side * (p - q)))] += w; }); x.n++;
    abs.forEach((w, k) => { x.abs[k + 8] += w / all; }); x.abs[Math.min(7, Math.abs(h - a))]++; tot.forEach((w, k) => { x.tot[k + 16] += w / all; }); x.tot[Math.min(15, h + a)]++; fav.forEach((w, k) => { x.fav[k + 13] += w / all; }); x.fav[Math.max(0, Math.min(12, 6 + side * (h - a)))]++;
    x.sq[0] += h + a - mt / all; x.sq[1] += (h + a - mt / all) ** 2; x.sq[2] += h - a - md / all; x.sq[3] += (h - a - md / all) ** 2;
    if (R[i + 4] >= 0) { let q = Math.exp(-t * R[i + 10] * v.p1), k = 0; for (; k < 7; k++) { x.p1[8 + k] += q; q *= t * R[i + 10] * v.p1 / (k + 1); } x.p1[Math.min(7, R[i + 4])]++; }
    const l = 3 * R[i + 12]; lg[l]++; lg[l + 1] += h === a ? 1 : 0; lg[l + 2] += abs[0] / all;
  }
  return { o, lg };
}
export const START = { level: 1, big: 0.054, slope: 1.03, rest: 0.3, pair: 0.1, late: -0.09, k: 60, by: [1.31, 0.7, 0.91, 1.33, 1.11, 1], tilt: 0.7, otHome: 0, p1: 1 };
if (!isMainThread && workerData && workerData.fit) {
  const store = openStore(), all = []; for (const [ut, no] of workerData.fit) all.push(rowsOf(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), no)); const n = all.reduce((a, x) => a + x.length, 0), R = new Float64Array(n); let at = 0; for (const x of all) { R.set(x, at); at += x.length; }
  parentPort.on("message", (m) => { if (m.end) process.exit(0); parentPort.postMessage(m.table ? table(R, m.v, m.leagues) : lossOf(R, m.v, new Float64Array(8))); }); parentPort.postMessage("ready");
}
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x, i) => [x[0], i]), T = 4, late = Date.now() + 200e3;
  /* LOCKED NOTE #862: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const w = Array.from({ length: T }, (_, i) => new Worker(fileURLToPath(import.meta.url), { workerData: { fit: list.filter((_x, k) => k % T === i) } })), gone = new Promise((_ok, no) => w.forEach((x) => x.once("exit", () => no(new Error("a thread stopped before the end"))))), ask = (msg) => Promise.race([gone, Promise.all(w.map((x) => new Promise((done, stop) => { x.once("message", done); x.once("error", stop); if (msg) x.postMessage(msg); })))]); gone.catch(() => {}); await ask(null);
  let tried = 0; const at = async (v) => { tried++; const o = await ask({ v }), s = new Float64Array(8); o.forEach((x) => x.forEach((y, i) => { s[i] += y; })); return { a: s[1] / s[0], b: s[5] / s[4], oa: s[3] / s[2], ob: s[7] / s[6], n: [s[0], s[4]] }; }, copy = (v) => JSON.parse(JSON.stringify(v)), tell = (r) => "score " + r.a.toFixed(5) + " | " + r.b.toFixed(5) + ", after a draw " + r.oa.toFixed(5) + " | " + r.ob.toFixed(5);
  let v = copy(START), best = await at(v); console.log("Games before and since: " + best.n.join(", ")); console.log("plain luck: " + tell(await at(Object.assign(copy(v), { k: 1e6, by: [1, 1, 1, 1, 1, 1], tilt: 0.5 })))); console.log("start: " + tell(best));
  /* one number after the other, with smaller and smaller steps */
  const parts = [["level", 0.004], ["big", 0.01], ["slope", 0.02], ["rest", 0.06], ["pair", 0.04], ["late", 0.04], ["k", 15], ["by.0", 0.04], ["by.1", 0.03], ["by.2", 0.03], ["by.3", 0.04], ["by.4", 0.04], ["by.5", 0.04], ["tilt", 0.1], ["otHome", 0.01]], get = (x, k) => (k.startsWith("by.") ? x.by[k[3]] : x[k]), put = (x, k, y) => { const c = copy(x); if (k.startsWith("by.")) c.by[k[3]] = y; else c[k] = y; return c; }, value = (r, k) => (k === "tilt" || k === "otHome" ? r.oa : r.a);
  for (let round = 0; round < 6 && Date.now() < late; round++) for (const p of parts) { let step = p[1] / 2 ** Math.max(0, round - 1), moved = false; for (const dir of [1, -1]) { for (;;) { const c = put(v, p[0], get(v, p[0]) + dir * step); if (p[0] === "k" && !(c.k > 5)) break; const r = await at(c); if (value(r, p[0]) < value(best, p[0]) - 1e-7) { v = c; best = r; moved = true; } else break; if (Date.now() > late) break; } if (moved) break; } }
  for (const k of Object.keys(v)) if (typeof v[k] === "number") v[k] = Math.round(v[k] * 1e4) / 1e4; v.by = v.by.map((x) => Math.round(x * 1e3) / 1e3); best = await at(v); console.log("fitted after " + tried + " tries: " + tell(best) + "\n" + JSON.stringify(v));
  for (const [name, c] of [["without one-sided", { big: 0 }], ["without rest", { rest: 0 }], ["without the pair", { pair: 0 }], ["without the end of the season", { late: 0 }], ["slope 1", { slope: 1 }], ["split as plain luck", { k: 1e6 }], ["differences as plain luck", { by: [1, 1, 1, 1, 1, 1] }]]) console.log("  " + name + ": " + tell(await at(Object.assign(copy(v), c))));
  const o = await ask({ v, table: true, leagues: list.length }), S = o[0]; for (const x of o.slice(1)) { x.o.forEach((y, b) => { for (const k of Object.keys(y)) if (k === "n") S.o[b].n += y.n; else y[k].forEach((q, i) => { S.o[b][k][i] += q; }); }); x.lg.forEach((q, i) => { S.lg[i] += q; }); }
  S.o.forEach((x, b) => { const pc = (y, n = x.n) => (100 * y / n).toFixed(2), l = (name, k, h, from) => console.log("  " + name + ": " + Array.from(x[k].slice(0, h)).map((y, i) => (x[k][h + i] > 0.002 * x.n ? (i - from) + " " + pc(y) + "/" + pc(x[k][h + i]) : "")).filter(Boolean).join("  ")); console.log((b ? "since" : "before") + " (real/called %), total off by " + (x.sq[0] / x.n).toFixed(4) + ", squared " + (x.sq[1] / x.n).toFixed(4) + "; margin off by " + (x.sq[2] / x.n).toFixed(4) + ", squared " + (x.sq[3] / x.n).toFixed(4)); l("difference", "abs", 8, 0); l("favourite's margin", "fav", 13, 6); l("total", "tot", 16, 0); l("first period", "p1", 8, 0); });
  console.log("level games by league (games, real %, called %): " + list.slice(0, 45).map(([ut, i]) => index.leagues[ut].title + " " + S.lg[3 * i] + " " + (100 * S.lg[3 * i + 1] / S.lg[3 * i]).toFixed(1) + "/" + (100 * S.lg[3 * i + 2] / S.lg[3 * i]).toFixed(1)).join("; ")); w.forEach((x) => x.postMessage({ end: true }));
}
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Fit: " + ((e && e.stack) || e)); process.exit(1); });
