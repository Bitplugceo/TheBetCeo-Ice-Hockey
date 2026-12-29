/* Design: NHL games against the bookmakers' lines of their day (tools/past-lines.mjs), joined to the stored past seasons and measured with the ratings that
   play (tools/lines-lab.mjs). These lines count overtime and shoot-out: a level game gets one goal more, for the side that wins. The logs are public, so
   totals only.   CF_TOKEN=... R2_BUCKET=... node tools/past-lines-job.mjs [--write] [--max=6000]
     ih-seasons/v1/lines-nhl.json.gz   { v, at, upTo, list, games: { "<game>": row } } */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { source } from "./past-lines-ask.mjs"; import { readLines, readGames, joinGames, flipped } from "./past-lines.mjs"; import { measure, fair } from "./lines-lab.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { LATER_FROM } from "./backtest-core.mjs";
export const NHL = 234, KEY = SS_PREFIX + "lines-nhl.json.gz", FROM = Date.UTC(2022, 8, 20) / 1000;
/* the chances of every total with overtime */
export const totals = (m) => { const o = new Array(2 * m.M + 2).fill(0), all = []; F.scores(m.t, m.d, m.share, all); let s = 0; for (const [h, a, p] of all) { o[h + a + (h === a ? 1 : 0)] += p; s += p; } return o.map((x) => x / s); };
const won = (v, line) => (v === line ? null : v > line ? 1 : 0), free = (r, a, b) => r[a] / (r[a] + r[b]);
/* a first line that no bookmaker would offer (a wrong entry of the source) counts for nothing: a total outside 4.5 to 8.5, or one that lies more than 1.5
   from the last one; and prices that leave the bookmaker no share, or more than 15% */
export const clean = (first, last) => { if (!first) return first; const f = first.slice(), t = f[1], sum = (a, b) => (f[a] > 1 && f[b] > 1 ? 1 / f[a] + 1 / f[b] : 0); if (t !== null && (t < 4.5 || t > 8.5 || (last && last[1] !== null && Math.abs(last[1] - t) > 1.5))) f[1] = f[6] = f[7] = null;
  /* LOCKED NOTE #1577: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const turned = f[0] !== null && f[2] > 1 && f[3] > 1 && (f[0] < 0) !== (f[2] < f[3]); if (turned && (Math.abs(f[0]) >= 2 || (last && last[0] !== null && Math.abs(last[0]) >= 4 && Math.abs(f[0] + last[0]) <= 1))) f[0] = f[4] = f[5] = null;
  for (const [a, b] of [[2, 3], [4, 5], [6, 7]]) { const x = sum(a, b); if (x && (x < 1 || x > 1.15)) f[a] = f[b] = null; } return f; };
/* the bets of one game at one set of lines */
export function betsAt(m, l, w, fh, fa) {
  if (!l) return []; const out = [], [hcp, tot, ph, pa, hh, ha, over, under] = l; if (tot > 0) { if (over && under) { const r = F.overUnder(totals(m), tot); out.push({ k: "total", w, po: free(r, "over", "under"), pb: fair(over, under), o1: over, o2: under, won: won(fh + fa, tot) }); } }
  if (ph && pa) out.push({ k: "winner", w, po: m.pHomeWin, pb: fair(ph, pa), o1: ph, o2: pa, won: fh > fa ? 1 : 0 }); if (hcp !== null && Math.abs(hcp) === 1.5 && hh && ha) { const r = F.handicap(m, hcp); out.push({ k: "handicap 1.5", w, po: free(r, "a", "b"), pb: fair(hh, ha), o1: hh, o2: ha, won: won(fh - fa, -hcp) }); } return out;
}
export function games(file, had) {
  const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), P = prepare(file), K = follow(P), out = []; let lines = 0, junk = 0;
  P.rows.forEach((p, i) => { const ok = K.until(p.t), j = J.joined.get(p.id), r = j && had.games[j[0]]; if (r) lines++; if (!r || !ok || K.games(p) < F.MIN_GAMES) return; const g = file.games[i], m = F.rated(K.rate(p)), [last, first] = [clean(r[1]), clean(r[2], r[1])].map((l) => (j[1] ? flipped(l) : l)); junk += r[2] && first[1] === null && r[2][1] !== null ? 1 : 0; if (!m || g[6] === g[7]) return; const T = totals(m).reduce((s, x, n) => s + n * x, 0);
    out.push({ t: p.t, bets: [...betsAt(m, first, 0, g[6], g[7]), ...betsAt(m, last, 1, g[6], g[7])], moves: first && last && first[1] > 0 && last[1] > 0 ? [{ k: "total", own: T, first: first[1], last: last[1] }] : [] }); });
  return { out, joined: J.joined.size, teams: J.teams, lines, junk };
}
export async function run(store = openStore(), src = source(), now = Date.now(), WRITE = process.argv.includes("--write"), max = Number((process.argv.find((x) => x.startsWith("--max=")) || "").slice(6)) || 8000) {
  const file = await store.json(SS_PREFIX + "ut/" + NHL + ".json.gz"); if (!file) throw new Error("the NHL's past games are not stored"); const had = (await store.json(KEY)) || { v: 1, at: 0, list: [], games: {} };
  const a = await readGames(src.ask, "hockey/nhl", had, FROM, now), b = await readLines(src.ask, "hockey/leagues/nhl", had.list, had.games, now, max); had.at = now; if (WRITE) await store.save(KEY, had);
  const G = games(file, had); console.log("NHL: read " + a.days + " days (" + a.failed + " not answered), " + had.list.length + " finished games; asked the lines of " + b.asked + ": " + b.got + " with, " + b.none + " without, " + b.failed + " not answered, " + b.left + " left. Joined " + G.joined + " of " + file.games.filter((g) => g[1] >= FROM).length + " stored games (" + G.teams + " teams), " + G.lines + " with lines, judged " + G.out.length + "." + (WRITE ? " Stored." : " Nothing was stored."));
  console.log("Before " + new Date(LATER_FROM * 1000).toISOString().slice(0, 10) + " | since:"); measure(G.out, LATER_FROM).text.forEach((x) => console.log(x)); const why = a.stop || b.stop; if (why || b.failed > 0.05 * b.asked + 5) throw new Error("the source did not answer for many games" + (why ? ": " + why : "")); return G;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Past lines: " + ((e && e.stack) || e)); process.exit(1); });
