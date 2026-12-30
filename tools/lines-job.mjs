/* Design: Every hour the pieces the Worker put away (worker/lines.js) are folded into one file per game day, together with the final scores, which this job
   reads from Sportradar itself. The pieces are deleted only after the day files are stored. It reaches the storage directly, so it uses none of the
   Worker's daily requests. The same file stands in the ice hockey, American football, tennis and baseball engines.
   CF_TOKEN=... R2_BUCKET=... node tools/lines-job.mjs            -> only shows what it would do
   CF_TOKEN=... R2_BUCKET=... node tools/lines-job.mjs --write    -> stores the day files and deletes the folded pieces */
import { fileURLToPath } from "url"; import path from "path";
import { PREFIX, SPORTRADAR, OLD } from "../worker/lines-sport.js"; import { openStore } from "./r2-store.mjs"; import { BOOKS_PREFIX, booksHealth } from "../worker/books.js"; import { sportyHealth } from "./lines-names.mjs";
import { unpack, packScores, newStore, loadDay, foldPiece, coverage, pieceCount, countPiece, dayOf } from "./lines-core.mjs";
const HOUR = 3600e3, DAY = 864e5, RAW = PREFIX + "raw/", DAYS = PREFIX + "days/", SR = process.env.SR_BASE || "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
/* which days' games are asked: today's and yesterday's every hour, the day before and the four to come every six hours and the first time */
export const scoreDays = (now, first) => (first || new Date(now).getUTCHours() % 6 === 0 ? [-2, -1, 0, 1, 2, 3, 4] : [-1, 0]).map((d) => dayOf(now + d * DAY));
/* what is wrong with the recorder, or null. meta: what the reader of Bangbet and Superbet keeps of itself. A time without games is no fault, and one bookmaker that refuses is none either as long as another answers */
export function trouble(meta, seen, now) {
  const m = (meta && meta.bangbet) || {}, at = Number(meta && meta.at) || 0, ok = Number(m.okAt) || 0;
  if (!at || now - at > 3 * HOUR) return "the reader of the bookmakers stands still (last run " + (at ? Math.round((now - at) / 60e3) + " min ago" : "never") + ")";
  if (now - ok > 3 * HOUR && !seen.sb.pieces && !seen.bb.pieces) return "no bookmaker has let a read through for " + (ok ? Math.round((now - ok) / 60e3) + " min" : "a long time") + " (Bangbet: " + (m.err || "no error named") + ")";
  return seen.sr.pieces ? null : "no score list was read";
}
async function readScores(day) {
  for (let i = 0; i < 3; i++) try { if (i) await new Promise((f) => setTimeout(f, 2000 * i)); const r = await fetch(SR + "sport_matches/" + SPORTRADAR + "/" + day + "/1", { signal: AbortSignal.timeout(30000) }); if (r.ok) return packScores(await r.json(), day, Date.now()); } catch (_e) { /* asked again */ }
  return null;
}
async function main() {
  const store = openStore(), WRITE = process.argv.includes("--write"), now = Date.now(), keyAt = (k) => Number((/-(\d+)\.json$/.exec(k) || [])[1]) || 0, meta = await store.json(BOOKS_PREFIX + "meta.json").catch(() => null);
  try { console.log(await sportyHealth(store, now)); } catch (e) { console.log("SportyBet's list could not be looked at: " + ((e && e.message) || e)); }
  try { for (const l of booksHealth(meta, now)) console.log("Bookmaker " + l); } catch (e) { console.log("The bookmakers could not be looked at: " + ((e && e.message) || e)); }
  const waiting = await store.list(RAW), keys = waiting.filter((k) => keyAt(k) && !k.startsWith(RAW + "cb-")).sort((a, b) => keyAt(a) - keyAt(b)), have = (await store.list(DAYS)).map((k) => (/(\d{4}-\d\d-\d\d)\.json\.gz$/.exec(k) || [])[1]).filter(Boolean), kind = (s) => keys.filter((k) => k.startsWith(RAW + s + "-")).length;
  console.log("Pieces waiting: " + keys.length + " (SportyBet " + kind("sb") + ", Bangbet " + kind("bb") + ", Superbet " + kind("sp") + "); day files: " + have.length);
  const st = newStore(), from = dayOf((keys.length ? keyAt(keys[0]) : now) - 4 * DAY), done = [], seen = pieceCount(); let bad = 0, stuck = 0, rows = 0;
  for (const day of have.filter((d) => d >= from)) { const f = await store.json(DAYS + day + ".json.gz"); if (!f) throw new Error("day file " + day + " could not be read"); loadDay(st, day, f); }
  /* the games first, so each has its own two teams in their own order before a bookmaker's lines are laid beside them */
  const scores = []; for (const day of scoreDays(now, !have.length)) { const p = await readScores(day); if (!p) { console.log("::warning::The games of " + day + " could not be read."); continue; } scores.push(p); foldPiece(st, p); countPiece(seen, p); }
  for (let i = 0; i < keys.length; i += 6) for (const [k, text] of await Promise.all(keys.slice(i, i + 6).map(async (k) => [k, await store.text(k)]))) {
    let p = null; try { p = JSON.parse(text); p = unpack(p); } catch (_e) { p = null; } if (!p) { bad++; if (now - keyAt(k) > DAY) stuck++; continue; }
    try { rows += foldPiece(st, p); countPiece(seen, p); done.push(k); } catch (e) { bad++; console.log("::warning::A piece could not be read: " + String((e && e.message) || e).slice(0, 120)); }
  }
  for (const p of scores) foldPiece(st, p); /* and once more: the score and the start of the results source stand last */
  console.log("Folded " + done.length + " pieces (" + rows + " looks at a game), " + bad + " unreadable.");
  for (const [src, name] of [["sb", "SportyBet"], ["bb", "Bangbet"], ["sp", "Superbet"], ["sr", "Games and scores"]]) { const c = seen[src]; console.log(name + ": " + c.pieces + " pieces, " + c.ids.size + " games, " + c.looks + " looks" + (src === "sr" ? "" : "; total open " + c.open + ", without a price " + c.bare + ", closed " + c.shut + "; looks by market: " + (Object.entries(c.mk).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + " " + n).join(", ") || "none")) + "."); }
  const changed = [...st.changed].sort(); if (WRITE) for (const day of changed) await store.save(DAYS + day + ".json.gz", { v: 1, day, at: now, games: st.days.get(day) });
  const cov = {}, old = ((await store.json(PREFIX + "coverage.json")) || {}).days || {}; for (const [day, games] of st.days) if (day < dayOf(now) && Object.keys(games).length) cov[day] = coverage(games, now);
  for (const day of Object.keys(cov).sort()) { const c = cov[day]; if (c.games) console.log(day + ": " + c.games + " of " + c.of + " games with lines, final score " + c.score + "%" + [["SportyBet", c.sb], ["Bangbet", c.bb], ["Superbet", c.sp]].filter((x) => x[1].games).map(([n, x]) => " | " + n + " " + x.games + ": first line " + x.first + "%, last line " + x.last + "% (" + x.lastMin + " min before the start)").join("") + " | more than one " + c.both); }
  console.log((WRITE ? "Stored " : "Would store ") + changed.length + " day files."); const why = trouble(meta, seen, now) || (stuck ? stuck + " pieces can not be read for more than a day; they are kept" : null); if (bad) console.log("::warning::" + bad + " pieces can not be read.");
  if (WRITE) {
    const all = Object.assign(old, cov), days = {}; Object.keys(all).sort().slice(-400).forEach((d) => { days[d] = all[d]; }); await store.save(PREFIX + "coverage.json", { v: 1, at: now, days });
    for (let i = 0; i < done.length; i += 8) await Promise.all(done.slice(i, i + 8).map((k) => store.remove(k))); console.log("Deleted " + done.length + " folded pieces.");
    /* what is left of a bookmaker that is no longer read: nothing uses it any more. A few hundred files in each run */
    let gone = 0; for (const p of OLD) { const l = (await store.list(p)).slice(0, 400); for (let i = 0; i < l.length; i += 8) await Promise.all(l.slice(i, i + 8).map((k) => store.remove(k))); gone += l.length; } if (gone) console.log("Deleted " + gone + " old saved answers of a bookmaker that is no longer read.");
  }
  if (why) { console.log("::error::Line history: " + why); process.exit(1); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log("::error::Line history: " + ((e && e.stack) || e)); process.exit(1); });
