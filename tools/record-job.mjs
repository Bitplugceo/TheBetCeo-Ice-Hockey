/* Design: The tracked record beside the bookmaker's middle line and beside the odds that were really offered. It only reads, straight from the storage, and
   prints totals: the log of this repository is public, so no pick is ever printed. CF_TOKEN=... R2_BUCKET=... node tools/record-job.mjs */
import fs from "node:fs"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { PREFIX } from "../worker/lines-sport.js"; import { betOf, wonAt, newest, sum, tell, KINDS } from "./record-core.mjs";
const user = () => /const TRACKER_FIXED_USER_KEY = "([^"]+)"/.exec(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"))[1], day = (ms) => new Date(ms).toISOString().slice(0, 10);
export async function readPicks(store) {
  const at = "kv/tk3:" + user() + ":", m = await store.json(at + "m"), ids = Object.keys((m && m.chunks) || {}), out = []; for (let i = 0; i < ids.length; i += 8) for (const list of await Promise.all(ids.slice(i, i + 8).map((id) => store.json(at + "c:" + id)))) out.push(...(Array.isArray(list) ? list : []));
  return out;
}
export async function readGames(store, days) { const out = {}; for (let i = 0; i < days.length; i += 6) for (const f of await Promise.all(days.slice(i, i + 6).map((d) => store.json(PREFIX + "days/" + d + ".json.gz")))) Object.assign(out, (f && f.games) || {}); return out; }
async function run() {
  const store = openStore(), picks = await readPicks(store), of = (s) => picks.filter((p) => String(p.resultStatus || "").toLowerCase() === s).length; console.log("Tracked picks: " + picks.length + " (won " + of("win") + ", lost " + of("loss") + ", given back " + of("push") + ").");
  const all = picks.map(betOf).filter((b) => b && (b.status === "win" || b.status === "loss" || b.status === "push")), games = await readGames(store, [...new Set(all.map((b) => day(b.start || b.at)))].sort().slice(-12)); console.log("Finished and readable: " + all.length + ", first game " + day(Math.min(...all.map((b) => b.start || b.at))) + "; games with recorded lines: " + Object.keys(games).length + ".");
  const odd = all.filter((b) => { const w = wonAt(b, b.line); return (b.status === "win" && w !== 1) || (b.status === "loss" && w !== 0); }).length; if (odd) console.log("::warning::" + odd + " picks do not agree with their own score.");
  const show = (title, list) => {
    const moved = list.filter((b) => Math.abs(b.line - b.mid) > 0.5 + 1e-6), one = newest(moved), last = newest(list); if (!last.length) return; console.log("\n" + title + ": " + list.length + " picks, " + last.length + " different bets");
    if (one.length) { console.log("  moved to a safer line, as played:      " + tell(sum(one, (b) => b.line, games))); console.log("  the same bets at the middle line:      " + tell(sum(one, (b) => b.mid, games))); }
    console.log("  every bet at the middle line:          " + tell(sum(last, (b) => b.mid, games)));
    for (const k of Object.keys(KINDS)) { const l = last.filter((b) => b.market === k); if (l.length) console.log("    " + k + ": " + tell(sum(l, (b) => b.mid, games))); }
    for (const [lo, hi] of [[0, 0.55], [0.55, 0.58], [0.58, 0.61], [0.61, 0.65], [0.65, 0.7], [0.7, 1.01]]) { const l = last.filter((b) => b.midChance !== null && b.midChance >= lo && b.midChance < hi); if (l.length) console.log("    called " + Math.round(lo * 100) + "-" + Math.min(100, Math.round(hi * 100)) + "%: " + tell(sum(l, (b) => b.mid, games))); }
  };
  show("All", all); for (const f of [...new Set(all.map((b) => b.formula))]) show("Formula " + f, all.filter((b) => b.formula === f)); for (const d of [...new Set(all.map((b) => day(b.start || b.at)))].sort().slice(-3)) show("Games of " + d, all.filter((b) => day(b.start || b.at) === d));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Record: " + ((e && e.stack) || e)); process.exit(1); });
