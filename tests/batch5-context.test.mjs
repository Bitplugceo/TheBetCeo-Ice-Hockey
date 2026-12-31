/* Batch 5 context live. Owner approved all 22, live-immediately, free only.
   Small capped terms; unknown = no term + wider interval; auto-demote
   flags persisted. Terms/caps labelled unverified where they are. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
let B5 = null;
try {
  const src = read("parts/08-engine/13-ih-context.js");
  const win = {};
  B5 = new Function("window", src + "\nreturn window.IHBatch5;")(win);
} catch (e) { console.log("load context:", e.message); }
ok("IHBatch5 loads", !!B5);
if (B5) {
  ok("placeholders labelled", B5.PLACEHOLDER === true);
  /* unknown: no term, wider */
  const unk = B5.terms({});
  ok("unknown no dt/dd", unk.dt === 0 && unk.dd === 0);
  ok("unknown widens", unk.widen > 0 && unk.unknown.length >= 4);
  ok("unknown why plain", /unknown/i.test(unk.why));
  /* goalie save%: better home goalie lowers away scoring -> dd up, dt down */
  const g = B5.terms({ goalie: { homeSave: 0.925, awaySave: 0.895, homeStartP: 0.9, awayStartP: 0.9, homeShots: 900, awayShots: 900 } });
  ok("goalie term direction", g.dd > 0 && g.dt < 0.05);
  ok("goalie capped", Math.abs(g.dd) <= B5.CAPS.goalie + 1e-9);
  const gThin = B5.terms({ goalie: { homeSave: 0.95, awaySave: 0.85, homeStartP: 0.5, awayStartP: 0.5, homeShots: 20, awayShots: 20 } });
  ok("goalie shrunk by shots/startP", Math.abs(gThin.dd) < Math.abs(g.dd));
  ok("goalie impossible save rejected", B5.terms({ goalie: { homeSave: 1.4, awaySave: 0.9 } }).families.goalie.known === false);
  /* xG/shots: home xG diff positive -> dd up, capped */
  const x = B5.terms({ xg: { homeFor: 3.4, homeAgainst: 2.4, awayFor: 2.5, awayAgainst: 3.2, games: 40 } });
  ok("xg direction+capped", x.dd > 0 && Math.abs(x.dd) <= B5.CAPS.xg + 1e-9 && Math.abs(x.dt) <= B5.CAPS.xg + 1e-9);
  ok("xg thin shrunk", Math.abs(B5.terms({ xg: { homeFor: 3.4, homeAgainst: 2.4, awayFor: 2.5, awayAgainst: 3.2, games: 3 } }).dd) < Math.abs(x.dd));
  /* PP/PK continuous: partial games still speak, shrunk */
  const ppFull = B5.terms({ pp: { homePP: 0.28, homePK: 0.85, awayPP: 0.15, awayPK: 0.75, homeOpp: 60, awayOpp: 60 } });
  const ppPart = B5.terms({ pp: { homePP: 0.28, homePK: 0.85, awayPP: 0.15, awayPK: 0.75, homeOpp: 8, awayOpp: 8 } });
  ok("pp direction", ppFull.dd > 0);
  ok("pp continuous not 5/5-or-nothing", ppPart.dd > 0 && ppPart.dd < ppFull.dd);
  ok("pp capped", Math.abs(ppFull.dd) <= B5.CAPS.pp + 1e-9);
  /* rest/travel */
  const rest = B5.terms({ rest: { homeDays: 3, awayDays: 0, awayTravelKm: 2500, homeTravelKm: 0 } });
  ok("rest/travel direction+capped", rest.dd > 0 && Math.abs(rest.dd) <= B5.CAPS.rest + 1e-9);
  ok("rest equal no term", Math.abs(B5.terms({ rest: { homeDays: 2, awayDays: 2 } }).dd) < 1e-9);
  /* absences */
  const ab = B5.terms({ absences: { homeValue: 0.4, awayValue: 0.05 } });
  ok("absences direction+capped", ab.dd < 0 && Math.abs(ab.dd) <= B5.CAPS.absences + 1e-9);
  /* venue/format keep-fields: known format no widen for it; unknown widens */
  const vf = B5.terms({ venue: { neutral: true, format: "3x20", periods: 3 } });
  ok("neutral venue removes home edge term", vf.dd < 0 && vf.families.venue.known === true);
  ok("known venue widens less than unknown", vf.widen < unk.widen);
  /* total cap across families */
  const all = B5.terms({ goalie: { homeSave: 0.94, awaySave: 0.86, homeStartP: 1, awayStartP: 1, homeShots: 2000, awayShots: 2000 },
    xg: { homeFor: 4, homeAgainst: 2, awayFor: 2, awayAgainst: 4, games: 82 },
    pp: { homePP: 0.35, homePK: 0.9, awayPP: 0.1, awayPK: 0.7, homeOpp: 200, awayOpp: 200 },
    rest: { homeDays: 5, awayDays: 0, awayTravelKm: 4000 },
    absences: { homeValue: 0, awayValue: 1 }, venue: { neutral: false, format: "3x20", periods: 3 } });
  ok("combined dt/dd capped", Math.abs(all.dt) <= B5.CAPS.total + 1e-9 && Math.abs(all.dd) <= B5.CAPS.total + 1e-9);
  ok("all known widen small", all.widen < unk.widen);
  /* demoted family applies nothing */
  const dem = B5.terms({ xg: { homeFor: 3.4, homeAgainst: 2.4, awayFor: 2.5, awayAgainst: 3.2, games: 40 } }, { flags: { xg: "demoted" } });
  ok("demoted family zero term", dem.dd === 0 && dem.families.xg.demoted === true);
  /* apply to model: grid rebuilt via Batch4 if present, else t/d shifted; sigma widened */
  const model = { t: 5.6, d: 0.2, lamH: 2.9, lamA: 2.7, share: [0.31, 0.35, 0.34], sigT: 0.4, sigD: 0.5, nEff: 20 };
  const applied = B5.apply(model, { rest: { homeDays: 3, awayDays: 0 } }, {});
  ok("apply shifts d, widens sigma, records", applied.model.d > 0.2 && applied.model.sigD > 0.5 && applied.terms && applied.model.contextWhy);
  ok("apply unknown only widens", (() => { const a = B5.apply(model, {}, {}); return a.model.d === 0.2 && a.model.sigT > 0.4; })());
  /* adapters: pure parsers, refusal/unknown degrade */
  const nhl = B5.parseNhlGoalies({ homeTeam: { goalies: [{ savePctg: 0.918, gamesStarted: 30 }] }, awayTeam: { goalies: [{ savePctg: 0.901, gamesStarted: 25 }] } });
  ok("nhl adapter parses", nhl && nhl.homeSave === 0.918 && nhl.source === "nhl-api-web" && /terms-risk/.test(nhl.terms));
  ok("nhl adapter garbage null", B5.parseNhlGoalies({ nope: 1 }) === null && B5.parseNhlGoalies(null) === null);
  const mp = B5.parseMoneyPuckCsv("team,xGoalsFor,xGoalsAgainst,games\nAAA,120,100,40\nBBB,90,130,40\n", "AAA", "BBB");
  ok("moneypuck adapter parses+credit", mp && Math.abs(mp.homeFor - 3) < 1e-9 && /MoneyPuck/.test(mp.credit) && /non-commercial/.test(mp.terms));
  ok("moneypuck missing team null", B5.parseMoneyPuckCsv("team,xGoalsFor\nAAA,1\n", "AAA", "ZZZ") === null);
  const ht = B5.parseHockeyTech({ home: { ppPct: 24.5, pkPct: 81.0, ppOpp: 55 }, away: { ppPct: 16.0, pkPct: 76.5, ppOpp: 50 } });
  ok("hockeytech adapter parses unverified", ht && Math.abs(ht.homePP - 0.245) < 1e-9 && /UNVERIFIED/.test(ht.terms));
  const eu = B5.parseEuropean({ home: { shotsFor: 31, shotsAgainst: 27, games: 30 }, away: { shotsFor: 26, shotsAgainst: 32, games: 30 } });
  ok("european shots adapter", eu && eu.homeFor > eu.awayFor && /UNVERIFIED/.test(eu.terms));
  /* budgets: busy-day design, refusal degrades, never promised */
  const bud = B5.budget("nhl", { usedToday: 9999 });
  ok("budget exhausted degrades", bud.allowed === false && /wider|NO PLAY/i.test(bud.degrade));
  ok("budget fresh allowed", B5.budget("nhl", { usedToday: 0 }).allowed === true);
  ok("moneypuck once daily", B5.budget("moneypuck", { usedToday: 1 }).allowed === false);
  ok("sources labelled", B5.SOURCES.nhl.terms.includes("terms-risk") && B5.SOURCES.moneypuck.credit.includes("MoneyPuck") && /UNVERIFIED/.test(B5.SOURCES.hockeytech.terms) && /UNVERIFIED/.test(B5.SOURCES.european.terms));
  ok("no hockey-reference scraping", !JSON.stringify(B5.SOURCES).toLowerCase().includes("hockey-reference"));
  /* flags persist + demote judge per family */
  const store = {};
  const fakeLS = { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } };
  B5.saveFlags({ xg: "demoted" }, fakeLS);
  ok("flags persisted", B5.loadFlags(fakeLS).xg === "demoted");
  const harm = Array.from({ length: 150 }, (_, i) => ({ pNew: 0.7, pOld: 0.55, w: i % 2 }));
  ok("family demote on proven harm", B5.judgeFamily("xg", harm, fakeLS).demote === true && B5.loadFlags(fakeLS).xg === "demoted");
  ok("family thin keeps serving", B5.judgeFamily("pp", harm.slice(0, 10), fakeLS).demote === false);
}
/* wiring */
ok("ORDER names context part", read("parts/ORDER-index.html").includes("parts/08-engine/13-ih-context.js"));
ok("runModel applies context live", /IHBatch5/.test(read("parts/08-engine/09-run-model-03.js")));
ok("adv PP/PK continuous", !/A\.length < 5 \|\| B\.length < 5/.test(read("parts/08-engine/09-run-model-02.js")));
console.log(`batch5-context: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
