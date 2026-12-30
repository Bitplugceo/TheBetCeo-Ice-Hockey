/* found on 30 Dec 2026 in basketball (settle refused, missing final period scores), the same fault here: the page of a finished game can have the score but no periods. The match card has them,
   and else the list of its season. The phone and the server ask it; only the same game with the same score counts. Made-up answers, no network. */
import { readFileSync } from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = readFileSync(path.join(root, "index.html"), "utf8"); let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const per = { ft: { home: 2, away: 2 }, ot: { home: 3, away: 2 }, p1: { home: 1, away: 0 }, p2: { home: 0, away: 2 }, p3: { home: 1, away: 0 } }, fin = { home: 3, away: 2 }, T = { home: { name: "A" }, away: { name: "B" } };
const info = (o) => Object.assign({ _id: 700, _seasonid: 9, teams: T, matchstatus: "result", status: { _id: 110, name: "AET" }, result: fin, periods: null }, o), card = (r) => ({ _id: 700, result: r, periods: per });
/* the phone */
{ const a = html.indexOf("function srHasPeriods(m)"), b = html.indexOf("/* END LOCKED INPUT */", a), src = html.slice(a, b); let asked = [];
  const run = async (o, second, season) => { asked = []; const srGet = async (p) => { asked.push(p.split("/")[0]); if (/^match_info/.test(p)) return { match: info(o) }; if (/^stats_match_get/.test(p)) { if (!second) throw new Error("down"); return second; } return { matches: season || [] }; };
    const f = new Function("srGet", "srHockeyIsEnded", "hockeyEventToCompetition", "srMatchToHockeyEvent", src + "\nreturn fetchHockeyCompetitionForEvent;")(srGet, (m) => m.matchstatus === "result", (x) => x, (x) => x), m = await f("700"); return [!!(m.periods && m.periods.p2), asked.length].join(); };
  const got = [await run({}, card(fin)), await run({}, null, [card(fin)]), await run({}, card({ home: 9, away: 2 })), await run({ periods: per }, card(fin)), await run({ matchstatus: "live" }, card(fin))];
  ok("the phone finds the periods of a finished game", got.join(" ") === "true,2 true,3 false,3 true,1 false,1", got); }
/* the server */
{ const M = await import("../new-worker.js"), Gate = Object.values(M).find((x) => typeof x === "function" && x.prototype && x.prototype.settleFetchSr); let asked = 0; const real = globalThis.fetch, doc = (d) => new Response(JSON.stringify({ doc: [{ data: d }] }));
  const run = async (o, second) => { asked = 0; globalThis.fetch = async (u) => { asked++; return /stats_match_get/.test(String(u)) ? second ? doc(second) : new Response("", { status: 500 }) : doc({ match: info(o) }); }; const r = await Gate.prototype.settleFetchSr.call(Object.create(Gate.prototype), "700"); return [r.ok, !!(r.payload && r.payload.periods), asked].join(); };
  const got = Gate ? [await run({}, card(fin)), await run({}, card({ home: 9, away: 2 })), await run({}, null), await run({ periods: per }, card(fin))] : []; globalThis.fetch = real;
  ok("the server keeps a finished game with its periods", got.join(" ") === "true,true,2 true,false,2 true,false,2 true,true,1", got); }
console.log((fail ? "FAIL" : "PASS") + " final periods: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
