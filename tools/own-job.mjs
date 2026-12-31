/* Design: The engine's own games at the bookmaker's real lines, played or not, and the honest win chance learnt from them (tools/honest-core.mjs). It reads the
   learner's records straight from the storage. Every record is judged with the formula of today: the ratings as they stood on the morning of the game, at the
   line of that moment; without a rating the record's own chance counts while the same formula made it. The log is public: totals only, never a game or a pick.
     ih-seasons/v1/honest.json.gz   the state of the test and the trust learnt, for the ratings file of the app
     ih-seasons/v1/own.json.gz      the table of the Learning page     CF_TOKEN=... R2_BUCKET=... node tools/own-job.mjs [--write] */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/ih-formula.js");
import { openStore } from "./r2-store.mjs"; import { shadowTell } from "../worker/books.js"; import { SS_PREFIX } from "./season-store.mjs"; import { rateSince, rateOf } from "./ratings-job.mjs"; import { RATING_ID } from "./ratings-core.mjs"; import { readPicks, user } from "./record-job.mjs"; import { betOf, KINDS } from "./record-core.mjs"; import { PREFIX as LINES } from "../worker/lines-sport.js"; import { lab, tellLab } from "./ev-lab.mjs"; import { moneyOf, priceRule, readDays, tellMoney, tellRule } from "./money-core.mjs";  import { report, table } from "./honest-core.mjs";
export const MK = ["ft", "team_a", "team_b", "p1", "handicap"], ID = F.ID + "/" + RATING_ID, HONEST_KEY = SS_PREFIX + "honest.json.gz", OWN_KEY = SS_PREFIX + "own.json.gz";
const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x)), free = (a, b) => (a + b > 0 ? a / (a + b) : null);
/* the chance of over (home) at a line */
export function chanceOf(m, k, line) { if (k === "handicap") { const r = F.handicap(m, line); return free(r.a, r.b); } const r = F.overUnder(k === "ft" ? m.totalDist : k === "team_a" ? m.pH : k === "team_b" ? m.pA : F.firstPeriod(m), line); return free(r.over, r.under); }
export const firstWon = (k, line, y) => { if (y === null || line === null) return null; const d = k === "handicap" ? y + line : y - line; return Math.abs(d) < 1e-9 ? null : d > 0 ? 1 : 0; };
/* what happened in a stored game, from its home side: goals of regular time, the handicap with overtime */
export const realOf = (g) => ({ ft: g[4] + g[5], team_a: g[4], team_b: g[5], p1: g[10] ? g[10][0] + g[11][0] : null, handicap: g[6] - g[7] });
/* rows: the learner's records; stored: match number -> { g: the stored game, r: its rating of that morning }; mids: "<game>|<market>" -> middle line of an old, moved pick */
export function betsOf(rows, stored, mids, now = Date.now()) {
  const loose = []; const best = new Map(), out = [], n = { records: 0, open: 0, none: 0, moved: 0, turned: 0, rated: 0 };
  for (const b of rows) { const id = (/^(?:sr:match:)?(\d+)$/.exec(String((b && b.eventId) || "")) || [])[1], t = Number(b && b.eventDateMs), at = Number(b && b.capturedAtMs); if (!id || !(t > 0) || !(at > 0) || !(at < t) || !Array.isArray(b.markets)) continue; const o = best.get(id); if (!o || at > o.at) best.set(id, { id, t, at, b }); }
  for (const { id, t, at, b } of best.values()) {
    n.records++; const s = stored.get(Number(id)), real = s && s.g ? realOf(s.g) : null, of = (k) => { const m = b.markets.find((x) => x && String(x.marketKey).toLowerCase() === k); return m ? num(m.actualValue) : null; };
    /* the record may hold the two teams the other way round than the source */
    const a = of("team_a"), c = of("team_b"), turned = real && a !== null && c !== null && (a !== real.team_a || c !== real.team_b); if (turned) n.turned++; const m = s && s.r && s.r[6] >= F.MIN_GAMES && !turned ? F.rated(rateOf(s.r)) : null; if (m) n.rated++; let any = false;
    for (const x of b.markets) { const k = String((x && x.marketKey) || "").toLowerCase(); if (!MK.includes(k)) continue; const v = String(x.formula || "").split("/")[0], play = x.decision === "PLAY", y = num(x.actualValue) !== null ? num(x.actualValue) : real && !turned ? real[k] : null; let line = num(x.line);
      if (play && !/^([2-9]|\d{2,})\./.test(v)) { const mid = mids.get(id + "|" + k); if (mid === undefined) { n.moved++; continue; } if (mid !== line) x.moved = true; line = mid; } if (line === null) continue;
      const u = String(x.side || "").toUpperCase(), side = u === "OVER" || u === "TEAM_A" ? 1 : u === "UNDER" || u === "TEAM_B" ? -1 : 0, w = num(x.winProbabilityRaw) !== null ? num(x.winProbabilityRaw) : num(x.winProbability), q = num(x.pushProbability) || 0, own = side && w !== null && w > 0 && q < 1 && !x.moved ? w / (1 - q) : null;
      const paid = !x.moved && num(x.paid) > 1 ? num(x.paid) : undefined;
      const p = m ? chanceOf(m, k, line) : own !== null && v === F.ID ? (side > 0 ? own : 1 - own) : null; const won = firstWon(k, line, y); if (p === null || !(p > 0 && p < 1)) { /* a played pick of an older formula: it says nothing about the chance of now, but the money counts it */ if (play && side) loose.push({ g: id, k, t, at, won, play, line, side, paid }); continue; } if (won !== null || y !== null) any = true;
      out.push({ g: id, k, lg: String(b.league || ""), t, at, p, won, play, line, paid, old: own, side: side || undefined, v: v || "before versions" }); }
    if (!any) { if (t > now - 6 * 36e5) n.open++; else n.none++; }
  }
  return { bets: out, loose, n };
}
/* games that began more than a day ago and still have no result of their own, and what the stored past seasons know about them. picks: [{ game, start }] still open */
export function late(rows, picks, stored, now) {
  const say = (name, ids) => { const l = [...ids.values()], fin = [...ids.keys()].filter((id) => (stored.get(Number(id)) || {}).g).length; return name + " " + l.length + (l.length ? " (final score in our storage: " + fin + "; began " + [[1, 2], [2, 4], [4, 8], [8, 999]].map(([a, b]) => a + (b > 900 ? "+" : "-" + b) + " days ago: " + l.filter((t) => now - t >= a * 864e5 && now - t < b * 864e5).length).join(", ") + ")" : ""); };
  const L = new Map(), done = new Set(), T = new Map();
  for (const b of rows) { const id = (/^(?:sr:match:)?(\d+)$/.exec(String((b && b.eventId) || "")) || [])[1], t = Number(b && b.eventDateMs); if (!id || !(t > 0) || !Array.isArray(b.markets)) continue; if (b.markets.some((m) => m && num(m.actualValue) !== null)) done.add(id); else if (t < now - 864e5) L.set(id, t); } for (const id of done) L.delete(id);
  for (const p of picks) if (!["win", "loss", "push", "void", "cancelled"].includes(p.status) && p.start > 0 && p.start < now - 864e5) T.set(p.game, p.start);
  return "Older than a day without a result: " + say("learner", L) + "; " + say("tracked picks, games", T) + ".";
}
/* the newest records as the server keeps them (their name begins with the time): the price of another bookmaker is noted there (parts/19-server/11-learn-route.js) */
export async function shadowOf(store, many = 100) {
  const keys = (await store.list("learn/" + user() + "/b/")).filter((k) => /\/IHAL-[0-9a-z]+-/.test(k)).sort((a, b) => parseInt(a.split("IHAL-")[1], 36) - parseInt(b.split("IHAL-")[1], 36)).slice(-many), rows = [];
  for (let i = 0; i < keys.length; i += 10) for (const r of await Promise.all(keys.slice(i, i + 10).map((k) => store.json(k).catch(() => null)))) if (r && Array.isArray(r.markets)) rows.push(...r.markets);
  return shadowTell(rows) + " (the newest " + keys.length + " records)";
}
export async function run(store = openStore(), WRITE = process.argv.includes("--write"), now = Date.now()) {
  const base = await store.json("evidence/v1/" + user() + "/base.json.gz"), rows = (base && base.rows) || []; if (!rows.length) throw new Error("the learner's records are not in the storage"); const first = Math.min(...rows.map((b) => Number(b && b.eventDateMs) || Infinity)) / 1000, index = await store.json(SS_PREFIX + "index.json"), want = new Set(rows.map((b) => Number((/(\d+)$/.exec(String((b && b.eventId) || "")) || [])[1]) || 0)), stored = new Map();
  const mine = (await readPicks(store)).map(betOf).filter(Boolean); mine.forEach((x) => want.add(Number(x.game)));
  const list = Object.entries((index && index.leagues) || {}).filter((x) => x[1].games >= 10).map((x) => Number(x[0])); for (let i = 0; i < list.length; i += 8) for (const f of await Promise.all(list.slice(i, i + 8).map((ut) => store.json(SS_PREFIX + "ut/" + ut + ".json.gz")))) { if (!f || !f.games.some((g) => want.has(g[0]))) continue; const r = rateSince(f, first - 86400); for (const g of f.games) if (want.has(g[0])) stored.set(g[0], { g, r: r[g[0]] || null }); }
  const mids = new Map(); for (const x of mine) if (x.mid !== null) mids.set(x.game + "|" + x.market, x.mid);
  console.log(late(rows, mine, stored, now) + " The learner's file is of " + new Date(Number(base.at || base.savedAt || 0) || 0).toISOString().slice(0, 16) + ".");
  console.log(await shadowOf(store).catch((e) => "Prices (shadow): could not be looked at: " + ((e && e.message) || e)));
  const { bets, loose, n } = betsOf(rows, stored, mids, now), H = report(bets, await store.json(HONEST_KEY), ID, now), T = table(bets, H), all = bets.concat(loose), paid = await readDays(store, LINES, all, now), money = moneyOf(all, paid, (b) => KINDS[b.k][0]), rule = priceRule(all, paid, (b) => KINDS[b.k][0]), out = ["Saved predictions: " + n.records + " games; " + n.rated + " with today's ratings, " + n.open + " not over yet, " + n.none + " without a result; " + n.moved + " old picks left out because the main line of that moment is not known.", ...T.out, tellMoney(money), tellRule(rule), ...tellLab(lab(all, paid, (b) => KINDS[b.k][0]))]; out.forEach((x) => console.log(x)); if (n.turned) console.log("Teams the other way round: " + n.turned + ".");
  console.log("Honest chance " + H.id + ": " + H.state + ", trust by league: " + Object.keys(H.par.trust).filter((k) => k.includes("|")).length + " learnt; before the test " + JSON.stringify(H.before) + "; test " + JSON.stringify(H.test));
  const { judged: _j, ...file } = H; if (WRITE && !T.games) { const was = await store.json(OWN_KEY); if (was && was.games > 0) throw new Error("no settled game was found, though " + was.games + " are stored: the stored result was left as it is"); } if (WRITE) { await store.save(OWN_KEY, { v: 1, at: now, games: T.games, play: T.play, all: T.all, money, text: out }); await store.save(HONEST_KEY, file); /* last: this is the one the app reads */ } console.log(WRITE ? "Stored for the app." : "Nothing was stored."); return { bets, H, T };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Own games: " + ((e && e.stack) || e)); process.exit(1); });
