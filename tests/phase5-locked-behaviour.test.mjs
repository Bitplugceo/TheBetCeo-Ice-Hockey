/* LOCKED NOTE #324: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED NOTE #1121 (LOCKED #1121): issue 246. Fixed for good, see LOCKED-NOTES.md. */
/* Phase 5 / audit issue 193 (LOCKED #193): behaviour tests for locked notes, run on
   the real functions cut out of index.html / new-worker.js / shared files.
   Made-up data only, no live services. A locked note that names this file in its
   "test" field is guarded by the behaviour below, not only by a text snippet.
   Covers audit issues 2, 3, 4, 22, 47, 103, 117, 139, 164, 174, 193 and 293 (LOCKED #326).
   Run: node tests/phase5-locked-behaviour.test.mjs */
import fs from "fs"; import vm from "vm"; import { createRequire } from "module";
import { check } from "../tools/locked-notes.mjs";
const req = createRequire(import.meta.url);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 300))); } };
function extract(src, name, sig) { let i = src.indexOf(sig || ("function " + name + "(")); if (i < 0) throw new Error("not found: " + name);
  if (src.slice(i - 6, i) === "async ") i -= 6;
  let d = 0; const j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error("unbalanced: " + name); }
const run = (code, ctx = {}) => { const c = vm.createContext(Object.assign({ console }, ctx)); vm.runInContext(code, c); return c; };

/* issue 2, issue 3, issue 4: shared helpers */
const TableView = req("../shared/table-view.js"), MatchOpen = req("../shared/match-open.js"), DataQuality = req("../shared/data-quality.js");
ok("issue 2 why UNAVAILABLE is not 'failed'", TableView.why({ form: { status: "UNAVAILABLE", text: "A 3/3" } }).some((l) => l.includes("not enough games")));
ok("issue 3 link null does not throw", MatchOpen.link(null) === "NaN vs NaN");
ok("issue 4 tier constructor is not a tier", DataQuality.make("constructor", 1) === null && JSON.stringify(DataQuality.make("full", 1)) === '["full",1]');

/* issue 22: period pair needs whole non-negative goals */
{
  const c = run(extract(html, "ih710PeriodPair"));
  ok("issue 22 period pair rejects boolean/fraction", Number.isNaN(c.ih710PeriodPair({ aQ: [true], bQ: [1] }, 0)) && Number.isNaN(c.ih710PeriodPair({ aQ: [0.5], bQ: [1] }, 0)));
  ok("issue 22 period pair sums real goals", c.ih710PeriodPair({ aQ: [2], bQ: [1] }, 0) === 3);
}

/* issue 103: strict finite gate behind the display line */
{
  const c = run(extract(html, "ihStrictFinite"));
  ok("issue 103 blank/array are not numbers", c.ihStrictFinite(" ") === false && c.ihStrictFinite([5.5]) === false && c.ihStrictFinite(true) === false);
  ok("issue 103 real lines pass", c.ihStrictFinite(-1.5) === true && c.ihStrictFinite("5.5") === true);
}

/* issue 47: manual settlement validates against the line at pick */
{
  const c = run(extract(html, "ihStrictFinite") + "\n" + extract(html, "ihValidateManualSettlementScore"),
    { actualForMarket: (p) => { const m = /^(\d+)-(\d+)$/.exec(p.actualScore); return m ? Number(m[1]) + Number(m[2]) : NaN; } });
  ok("issue 47 win claim under the line at pick is refused",
    c.ihValidateManualSettlementScore({ marketKey: "ft", side: "over", lineAtPick: 5.5 }, "win", "2-1").ok === false);
  ok("issue 47 win claim over the line at pick stands",
    c.ihValidateManualSettlementScore({ marketKey: "ft", side: "over", lineAtPick: 5.5 }, "win", "4-3").ok === true);
  ok("issue 47 unverifiable line is refused",
    c.ihValidateManualSettlementScore({ marketKey: "ft", side: "over" }, "win", "4-3").ok === false);
}

/* issue 117: booking with every leg dropped is an error, not Booked 0 */
{
  const c = run(extract(html, "bookSafe"), {
    root: { SlipBook: { run: async () => ({ legs: [], out: [], moved: [] }), moved: () => [] } },
    postBook: async () => "ABC123", legName: () => "x", esc: (s) => s,
  });
  let threw = "";
  try { await c.bookSafe([], [], null); } catch (e) { threw = e.message; }
  ok("issue 117 empty booking throws", /left out every game/.test(threw), threw);
}

/* issue 139: Edge Lab label() has no prototype members */
{
  const c = run(extract(html, "label", "function label(key) {"));
  ok("issue 139 label constructor/toString", c.label("constructor") === "constructor" && c.label("toString") === "toString" && c.label("ft") === "FT Total");
}

/* issue 164: a null/blank period is never graded as 0-0 */
{
  const c = run((worker.match(/^const PUSH_(?:NEVER|LATER)\b.*$/gm) || []).join("\n") + "\n" + extract(worker, "pushVerdict"));
  const w = { pk: "p", mt: "ft", g: { p: ["p1"], s: "total" }, line: 1.5, side: "over" };
  const m = { status: { name: "Finished", _id: 100 }, matchstatus: "result", result: { home: 3, away: 2 },
              teams: { home: { name: "A" }, away: { name: "B" } }, periods: { p1: { home: null, away: 1 } } };
  const v = c.pushVerdict(w, m);
  ok("issue 164 null period not graded at 0", v && v.st === "final", v);
  m.periods.p1.home = 1;
  ok("issue 164 real period grades", c.pushVerdict(w, m).st === "win");
}

/* issue 174: team-name score does not merge different clubs */
{
  const stop = /var SRM_STOP = \{[^}]*\};/.exec(worker)[0] + "\n" + /var SRM_GENERIC = \{[^}]*\};/.exec(worker)[0];
  const c = run(stop + "\n" + ["srmNorm", "srmWomen", "srmYouth", "srmReserve", "srmToks", "srmSim", "srmLike", "srmTeamScore"]
    .map((n) => extract(worker, n)).join("\n"));
  ok("issue 174 Real Madrid vs Madrid Estudiantes apart", c.srmTeamScore("Real Madrid", { name: "Madrid Estudiantes" }) < 0.8,
     c.srmTeamScore("Real Madrid", { name: "Madrid Estudiantes" }));
  ok("issue 174 same club still scores high", c.srmTeamScore("Real Madrid", { name: "Real Madrid" }) >= 0.8);
}

/* issue 193 / LOCKED #193: the guard itself fails when a behaviour test or its
   marker is missing, and passes for a note whose test names it. */
{
  const base = { n: 1, title: "Audit issue 999: guard self-check", was: "w", now: "n", file: "index.html", has: ["engineRelockBtn"] };
  ok("issue 193 guard flags a missing behaviour test",
    check([{ ...base, test: "tests/no-such-file.test.mjs" }]).some((b) => b.includes("behaviour test")));
  ok("issue 193 guard flags a test with no marker for the note",
    check([{ ...base, test: "tests/locked-notes.test.mjs" }]).some((b) => b.includes("no longer names")));
  ok("issue 193 guard passes when the test names the issue",
    check([{ ...base, title: "Audit issue 193: guard self-check", test: "tests/phase5-locked-behaviour.test.mjs" }]).length === 0);
}

/* issue 293 / LOCKED #326: unknown learner records are not "unpaused" (same
   cause as tennis tnLeaguePausedWhy). Real pauseFor/applyGate on made-up data:
   while the learner is still opening (or state is missing) a pick is held
   NO PLAY shadow and the learner load is kicked; once loaded and unpaused
   the pick stands. */
{
  let state = { batches: [], dbStatus: "opening" }, kicks = 0;
  const c = run([extract(html, "alState"), extract(html, "pauseFor"), extract(html, "applyGate")].join("\n"), {
    window: { ihALGetState: () => state, __ihALBridge: { init: () => { kicks++; } } },
    lc: (v) => String(v == null ? "" : v).toLowerCase().trim(), TRIAL: {}, CFG: { lm: { min: 1 } },
    scopes: () => new Map(), trials: () => [], scopeCache: {},
    forcePickNoPlayWithNote: (p, why) => { p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.noPlayReason = why; },
  });
  const held = { pick: "OVER 5.5", marketKey: "ft", league: "nhl" };
  ok("issue 293 opening learner holds pick NO PLAY shadow",
    c.applyGate(held, "nhl") === true && held.pick === "NO PLAY" && held.blockedPick === "OVER 5.5"
    && held.autoPaused === true && held.autoPauseScope === "learner-not-loaded" && kicks > 0, held);
  state = null;
  const heldNull = { pick: "OVER 5.5", marketKey: "ft", league: "nhl" };
  ok("issue 293 missing learner state holds pick NO PLAY shadow",
    c.applyGate(heldNull, "nhl") === true && heldNull.pick === "NO PLAY" && heldNull.blockedPick === "OVER 5.5", heldNull);
  state = { batches: [{ id: 1 }], dbStatus: "IndexedDB persistent" };
  const stands = { pick: "OVER 5.5", marketKey: "ft", league: "nhl" };
  ok("issue 293 loaded unpaused pick stands",
    c.applyGate(stands, "nhl") === false && stands.pick === "OVER 5.5" && c.pauseFor("nhl", "ft").paused === false, stands);
}

/* weak tests of the list, part 26 */
{ const c = run((worker.match(/^const PUSH_(?:NEVER|LATER)\b.*$/gm) || []).join("\n") + "\n" + extract(worker, "pushVerdict")), say = (home, away) => { const v = c.pushVerdict({ pk: "p", mt: "ft", g: { p: ["p1"], s: "total" }, line: 1.5, side: "over" }, { status: { name: "Finished", _id: 100 }, matchstatus: "result", result: { home: 3, away: 2 }, teams: { home: { name: "A" }, away: { name: "B" } }, periods: { p1: { home, away } } }); return v && v.st; }; ok("#246 a period that is blank, for one team or both, is not nil", [say("", 2), say(2, ""), say(" ", 2), say(undefined, 2)].every((x) => x === "final") && say("0", "2") === "win" && say(0, 1) === "loss", [say("", 2), say(2, ""), say(" ", 2), say(undefined, 2), say("0", "2"), say(0, 1)]); }
console.log(`phase5-locked-behaviour: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
