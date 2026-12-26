/* Design: The tracked record beside the bookmaker's middle line and beside the odds that were really offered. It only reads, straight from the storage, and
   prints totals: the log of this repository is public, so no pick is ever printed. CF_TOKEN=... R2_BUCKET=... node tools/record-job.mjs */
import fs from "node:fs"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { PREFIX } from "../worker/lines-sport.js"; import { betOf, wonAt, oddsAt, newest, sum, tell, KINDS } from "./record-core.mjs";
export const user = () => /const TRACKER_FIXED_USER_KEY = "([^"]+)"/.exec(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"))[1], day = (ms) => new Date(ms).toISOString().slice(0, 10);
export async function readPicks(store) {
  const at = "kv/tk3:" + user() + ":", m = await store.json(at + "m"), ids = Object.keys((m && m.chunks) || {}), out = []; for (let i = 0; i < ids.length; i += 8) for (const list of await Promise.all(ids.slice(i, i + 8).map((id) => store.json(at + "c:" + id)))) out.push(...(Array.isArray(list) ? list : []));
  return out;
}
export async function readGames(store, days) { const out = {}; for (let i = 0; i < days.length; i += 6) for (const f of await Promise.all(days.slice(i, i + 6).map((d) => store.json(PREFIX + "days/" + d + ".json.gz")))) Object.assign(out, (f && f.games) || {}); return out; }
async function run() {
  const store = openStore(), picks = await readPicks(store), of = (s) => picks.filter((p) => String(p.resultStatus || "").toLowerCase() === s).length; console.log("Tracked picks: " + picks.length + " (won " + of("win") + ", lost " + of("loss") + ", given back " + of("push") + ").");
  /* LOCKED NOTE #660: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const all = picks.map(betOf).filter((b) => b && (b.status === "win" || b.status === "loss" || b.status === "push")), games = await readGames(store, [...new Set(all.map((b) => day(b.start || b.at)))].sort().slice(-12)); console.log("Finished and readable: " + all.length + ", first game " + (all.length ? day(Math.min(...all.map((b) => b.start || b.at))) : "none") + "; games with recorded lines: " + Object.keys(games).length + ".");
  const odd = all.filter((b) => { const w = wonAt(b, b.line); return (b.status === "win" && w !== 1) || (b.status === "loss" && w !== 0); }).length; if (odd) console.log("::warning::" + odd + " picks do not agree with their own score.");
  const show = (title, list) => {
    const moved = list.filter((b) => Math.abs(b.line - b.mid) > 0.5 + 1e-6), one = newest(moved), last = newest(list); if (!last.length) return; console.log("\n" + title + ": " + list.length + " picks, " + last.length + " different bets");
    if (one.length) { console.log("  moved to a safer line, as played:      " + tell(sum(one, (b) => b.line, games))); console.log("  the same bets at the middle line:      " + tell(sum(one, (b) => b.mid, games))); }
    console.log("  every bet at the middle line:          " + tell(sum(last, (b) => b.mid, games)));
    for (const k of Object.keys(KINDS)) { const l = last.filter((b) => b.market === k); if (l.length) console.log("    " + k + ": " + tell(sum(l, (b) => b.mid, games))); }
    for (const [lo, hi] of [[0, 0.55], [0.55, 0.58], [0.58, 0.61], [0.61, 0.65], [0.65, 0.7], [0.7, 1.01]]) { const l = last.filter((b) => b.midChance !== null && b.midChance >= lo && b.midChance < hi); if (l.length) console.log("    called " + Math.round(lo * 100) + "-" + Math.min(100, Math.round(hi * 100)) + "%: " + tell(sum(l, (b) => b.mid, games))); }
  };
  /* does a pick win when its chance is above what the odds need, and what would be left of the coming picks */
  const value = (title, list) => {
    const l = newest(list).map((b) => [b, oddsAt(games, b, b.mid)]).filter((x) => x[1] && x[0].midChance !== null), cut = [["below what the odds need", (c, o) => c * o < 1], ["above it", (c, o) => c * o >= 1], ["odds under 1.50", (c, o) => o < 1.5], ["58% or more", (c) => c >= 0.58], ["58% or more, above what the odds need, odds from 1.50", (c, o) => c >= 0.58 && c * o >= 1 && o >= 1.5], ["above what the odds need, odds from 1.50", (c, o) => c * o >= 1 && o >= 1.5]];
    console.log("\n" + title + ", at the middle line with known odds: " + l.length + " of " + newest(list).length + " bets, average odds " + (l.reduce((t, x) => t + x[1], 0) / Math.max(1, l.length)).toFixed(2));
    for (const [name, f] of cut) { const y = l.filter(([b, o]) => f(b.midChance, o)).map((x) => x[0]); console.log("  " + name + ": " + y.length + (y.some((b) => b.actual !== null) ? ", " + tell(sum(y, (b) => b.mid, games)) : "")); }
    for (const k of Object.keys(KINDS)) { const y = l.filter((x) => x[0].market === k); if (y.length) console.log("  " + k + ": " + y.length + ", average odds " + (y.reduce((t, x) => t + x[1], 0) / y.length).toFixed(2) + ", average chance " + ((100 * y.reduce((t, x) => t + x[0].midChance, 0)) / y.length).toFixed(1) + "%, above what the odds need " + y.filter(([b, o]) => b.midChance * o >= 1).length); }
  };
  value("Finished", all); value("Finished, formula with the ratings", all.filter((b) => /^[12]\.1b5fta7$/.test(b.formula)));
  const open = picks.map(betOf).filter((b) => b && !["win", "loss", "push"].includes(b.status) && b.start > Date.now()), soon = await readGames(store, [...new Set(open.map((b) => day(b.start)))].sort().slice(0, 8)); for (const k of Object.keys(soon)) if (!games[k]) games[k] = soon[k]; if (open.length) value("Coming", open);
  show("All", all); for (const f of [...new Set(all.map((b) => b.formula))]) show("Formula " + f, all.filter((b) => b.formula === f)); for (const d of [...new Set(all.map((b) => day(b.start || b.at)))].sort().slice(-3)) show("Games of " + d, all.filter((b) => day(b.start || b.at) === d));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Record: " + ((e && e.stack) || e)); process.exit(1); });
