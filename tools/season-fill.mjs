/* Design: Reads and stores the past seasons (tools/season-store.mjs), once whole and then day by day. It asks the source and the storage directly, so it uses
   none of the Worker's daily requests. The app offers every competition with a game that day, so the day lists say which competitions there are.
   CF_TOKEN=... R2_BUCKET=... node tools/season-fill.mjs [--write] [--max=<competitions>] [--minutes=<at most>] */
import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs"; import { SPORTRADAR, BLOCKED } from "../worker/lines-sport.js";
/* how long it may read: empty is the usual, anything that is no time ends the run before a question */
/* LOCKED NOTE #829: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED NOTE #864: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const maxOf = (v) => { const t = String(v == null ? "" : v).trim(); if (t === "") return 1e9; if (!/^\d+$/.test(t) || !(Number(t) > 0)) throw new Error("--max must be a whole number above 0, not: " + t.slice(0, 20)); return Number(t); };
const minutesOf = (v) => { const t = String(v).trim(); if (t === "") return 40; if (!(Number(t) > 0) || !Number.isFinite(Number(t))) throw new Error("--minutes must be a number above 0, not: " + t.slice(0, 20)); return Number(t); };
const arg = (n, none) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : none; }, WRITE = process.argv.includes("--write"), day = (ms) => new Date(ms).toISOString().slice(0, 10);

/* every competition played on one day, with its running season */
export async function onDay(ask, date, into) {
  const d = await ask("sport_matches/" + SPORTRADAR + "/" + date + "/1"); let n = 0;
  /* LOCKED NOTE #484: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (const c of (d && d.data && d.data.sport && d.data.sport.realcategories) || []) for (const t of ((c && c.tournaments) || []).filter(Boolean)) {
    if (BLOCKED.test([c.name, t.name].join(" "))) continue; const ut = Number(t._utid), m = (t.matches || [])[0], sid = t.seasonid != null ? t.seasonid : m && m._seasonid; if (!ut || !sid) continue; n++;
    const x = into.get(ut) || { sids: [] }; x.country = x.country || String(c.name || ""); x.title = x.title || String(t.name || ""); if (!x.sids.includes(Number(sid))) x.sids.push(Number(sid)); into.set(ut, x);
  }
  return n;
}
/* the first time a whole year is looked at (every second day), later only the days since the last run, and always the coming week, so a new season is
   known before its first game */
export function daysToAsk(at, now) {
  const back = at ? Math.min(365, Math.ceil((now - at) / 864e5) + 1) : 365, out = []; for (let d = 1; d <= back; d += back > 14 ? 2 : 1) out.push(day(now - d * 864e5)); for (let d = 0; d <= 7; d++) out.push(day(now + d * 864e5)); return out;
}
/* which competitions have something new to read: unknown ones first */
export function toRead(all, leagues) {
  return [...all].sort((x, y) => (leagues[x[0]] ? 1 : 0) - (leagues[y[0]] ? 1 : 0) || x[0] - y[0]).filter(([ut, x]) => { const n = leagues[ut]; return !n || !n.older || x.sids.some((s) => !(n.seasons[s] && n.seasons[s].done)) || Object.values(n.seasons).some((s) => !s.done); });
}
export async function runFill(store = openStore(), src = source(), now = Date.now()) {
  const index = (await store.json(SS_PREFIX + "index.json")) || { v: 1, at: 0, leagues: {} }, all = new Map(), days = daysToAsk(index.at, now); for (let i = 0; i < days.length; i += 3) await Promise.all(days.slice(i, i + 3).map((d) => onDay(src.ask, d, all)));
  for (const ut of Object.keys(index.leagues)) if (!all.has(Number(ut))) all.set(Number(ut), { sids: [] });
  console.log("Competitions: " + all.size + " (" + days.length + " day lists read); stored so far: " + Object.keys(index.leagues).length); if (!all.size) throw new Error("no competition was found");
  const max = maxOf(arg("max", "")), whole = toRead(all, index.leagues), queue = whole.slice(0, max), late = Date.now() + minutesOf(arg("minutes", "")) * 60e3; let filled = 0, empty = 0, games = 0, stop = null;
  const work = async () => {
    while (queue.length && !stop && Date.now() < late) {
      const [ut, x] = queue.shift(), key = SS_PREFIX + "ut/" + ut + ".json.gz", was = index.leagues[ut];
      try {
        const r = await fill(src.ask, ut, x.sids, was, was ? await store.json(key) : null, now); if (!r) { empty++; continue; }
        r.note.country = x.country || (was && was.country) || ""; r.note.title = x.title || (was && was.title) || r.note.name; r.file.country = r.note.country; r.file.title = r.note.title;
        if (WRITE) await store.save(key, r.file); index.leagues[ut] = r.note; filled++; games += r.file.games.length; if (WRITE && filled % 20 === 0) await store.save(SS_PREFIX + "index.json", index);
      } catch (e) { stop = String((e && e.message) || e); }
    }
  };
  /* LOCKED NOTE #1601: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  await Promise.all([work(), work(), work()]); const was = index.at, dead = src.count.silent >= 5 && src.count.silent * 6 > src.count.asked; /* most questions stayed without an answer: the days are asked again next time */ index.at = stop ? 0 : dead || queue.length || max < whole.length ? was : now; if (WRITE) await store.save(SS_PREFIX + "index.json", index);
  const L = Object.values(index.leagues), S = L.flatMap((l) => Object.values(l.seasons));
  console.log("Asked the source " + src.count.asked + " times (" + (src.count.bytes / 1e6).toFixed(0) + " MB), no answer " + src.count.failed + ", refused " + src.count.refused + ". " + (WRITE ? "Stored " : "Would store ") + filled + " competitions with " + games + " games, " + empty + " without a finished game, " + queue.length + " left for the next run.");
  console.log("Now stored: " + L.length + " competitions, " + S.length + " seasons (" + S.filter((s) => s.done).length + " finished), " + L.reduce((a, l) => a + l.games, 0) + " games since " + day(SINCE * 1000) + ".");
  for (const [ut, l] of Object.entries(index.leagues).sort((x, y) => y[1].games - x[1].games).slice(0, 45)) console.log("  " + l.games + " games: " + (l.country ? l.country + ", " : "") + l.title + " (" + ut + "), " + Object.values(l.seasons).map((s) => (/(\d\d(\d\d)?([/-]\d\d(\d\d)?)?)\s*$/.exec(s.name) || [])[1] + ":" + s.games + "/" + s.listed).join(" "));
  /* LOCKED NOTE #181: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (stop) throw new Error(stop); if (dead) throw new Error("the source did not answer: " + src.count.silent + " questions"); return index;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runFill().catch((e) => { console.log("::error::Past seasons: " + ((e && e.stack) || e)); process.exit(1); });
