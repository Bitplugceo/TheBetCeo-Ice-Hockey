/* Batch 6 final learning. Owner approved all 22, live-immediately,
   free only. One calibration stack, market prior never shown and
   never resurrects NO PLAY, EV margin proven-only, league monitor,
   parlay joint internal-only, drift/rollback/storage, Odds API free
   closing adapter budget-labelled, brain proof-gated/off honest. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
let B6 = null;
try {
  const src = read("parts/08-engine/14-ih-learning.js");
  B6 = new Function("window", src + "\nreturn window.IHBatch6;")({});
} catch (e) { console.log("load learning:", e.message); }
ok("IHBatch6 loads", !!B6);
if (B6) {
  ok("placeholders labelled", B6.PLACEHOLDER === true);
  /* power de-vig: probabilities sum to 1, favourite shortened less */
  const dv = B6.powerDevig([1.5, 2.8]);
  ok("power devig sums 1", Math.abs(dv[0] + dv[1] - 1) < 1e-9 && dv[0] > 0.6 && dv[0] < 1 / 1.5 + 0.02);
  ok("power devig bad input null", B6.powerDevig([1.0, 2]) === null && B6.powerDevig([]) === null);
  /* calibration identity with no evidence */
  ok("calibration identity no evidence", Math.abs(B6.calibrate(0.62, {}) - 0.62) < 1e-12);
  ok("calibration identity n=0 coeffs", Math.abs(B6.calibrate(0.62, { coeffs: { a: 0.4, b: 1.3, g: 0.5 }, n: 0, marketP: 0.7 }) - 0.62) < 1e-12);
  /* market prior bounded, pulls toward market, never displayed fields */
  const pulled = B6.calibrate(0.60, { coeffs: { a: 0, b: 1, g: 0.25 }, n: 1000, marketP: 0.75 });
  ok("market prior pulls bounded", pulled > 0.60 && pulled < 0.75);
  const capped = B6.calibrate(0.60, { coeffs: { a: 5, b: 3, g: 5 }, n: 100000, marketP: 0.99 });
  ok("calibration bounded move", capped <= 0.60 + B6.CAPS.move + 1e-9);
  ok("demoted calibration identity", Math.abs(B6.calibrate(0.6, { coeffs: { a: 1, b: 1, g: 1 }, n: 5000, marketP: 0.9, demoted: true }) - 0.6) < 1e-12);
  /* never resurrects NO PLAY */
  const np = { pick: "NO PLAY", noPlay: true, winProbability: 0.6 };
  B6.applyPick(np, { coeffs: { a: 1, b: 1, g: 1 }, n: 5000, marketP: 0.9 });
  ok("never resurrects NO PLAY", np.pick === "NO PLAY" && np.winProbability === 0.6);
  const live = { pick: "OVER 5.5", winProbability: 0.6, pushProbability: 0 };
  B6.applyPick(live, { coeffs: { a: 0, b: 1, g: 0.25 }, n: 1000, marketP: 0.75 });
  ok("applyPick calibrates live pick", live.winProbability > 0.6 && live.calibration && live.calibration.applied === true);
  ok("market prior not stored for display", !("marketP" in live) && !JSON.stringify(live.calibration).includes("0.75"));
  /* hierarchical fit: pooled shrinks, thin cell near pooled */
  const rows = [];
  for (let i = 0; i < 400; i++) rows.push({ p: 0.7, y: i % 10 < 6 ? 1 : 0, market: "ft", league: "NHL", marketP: 0.65 });
  const fit = B6.fitCalibration(rows);
  ok("fit finds overconfidence", fit.pooled.a < 0 && fit.pooled.n === 400);
  ok("fit cell shrunk toward pooled", Math.abs(fit.cell("NHL", "ft").a - fit.pooled.a) < 0.2);
  ok("fit empty identity", B6.fitCalibration([]).pooled.n === 0);
  /* EV margin: zero start, proven losing band only */
  ok("ev margin zero no evidence", B6.evMargin([]).margin === 0);
  const losing = Array.from({ length: 400 }, (_, i) => ({ ev: 0.02, ret: i % 2 ? -1 : 0.6 }));
  const m = B6.evMargin(losing);
  ok("ev margin proven losing band", m.margin >= 0.01 && m.margin <= 0.05);
  const winning = Array.from({ length: 400 }, (_, i) => ({ ev: 0.02, ret: i % 2 ? -1 : 1.4 }));
  ok("ev margin zero when band wins", B6.evMargin(winning).margin === 0);
  ok("ev margin zero thin", B6.evMargin(losing.slice(0, 50)).margin === 0);
  /* league monitor */
  const bad = Array.from({ length: 200 }, (_, i) => ({ league: "SHL", market: "ft", y: i % 10 < 3 ? 1 : 0, p: 0.65, ret: -0.4 }));
  const mon = B6.leagueMonitor(bad);
  ok("league monitor pauses bad league", mon.SHL.state === "paused" || mon.SHL.state === "probation");
  ok("permanent kill owner-only", mon.SHL.permanentKill === false && B6.leagueMonitor(bad, { ownerKill: ["SHL"] }).SHL.permanentKill === true);
  const good = Array.from({ length: 200 }, (_, i) => ({ league: "NHL", market: "ft", y: i % 10 < 7 ? 1 : 0, p: 0.65, ret: 0.1 }));
  ok("league monitor healthy stays live", B6.leagueMonitor(good).NHL.state === "live");
  ok("cell pause scoped", (() => { const r = bad.concat(good.map((x) => ({ ...x, league: "SHL", market: "p1" })));
    const mm = B6.leagueMonitor(r); return mm.SHL.cells && (mm.SHL.cells.ft === "paused" || mm.SHL.cells.ft === "probation"); })());
  /* parlay joint copula: correlation raises joint vs independence for
     same-direction legs; placeholder rhos; internal only */
  const legs = [{ q: 0.7, qLo: 0.62, price: 1.6, league: "NHL", dir: "over" },
                { q: 0.7, qLo: 0.62, price: 1.6, league: "NHL", dir: "over" }];
  const j = B6.parlayJoint(legs);
  ok("joint placeholder rho", j.placeholder === true && j.rho > 0);
  ok("joint above independence same-dir", j.joint > 0.49 && j.joint < 0.7);
  ok("joint lower bound below joint", j.jointLo < j.joint && j.jointLo > 0);
  ok("rank score uses lower-bound EV", Math.abs(j.rankScore - (j.jointLo * 1.6 * 1.6 - 1)) < 1e-9);
  const txt = B6.parlayDisplay(legs);
  ok("joint/price/return not shown", !/\d/.test(txt.replace(/leg/gi, "")) || !/joint|price|return|odds/i.test(txt));
  ok("display has no numbers at all", !/\d/.test(txt));
  /* drift + rollback drill + storage */
  const drift = B6.driftAlarms([{ day: "2026-12-01", brier: 0.20 }, { day: "2026-12-31", brier: 0.30 }]);
  ok("drift alarm fires", drift.alarms.length >= 1 && drift.placeholder === true);
  ok("drift quiet when stable", B6.driftAlarms([{ brier: 0.2 }, { brier: 0.205 }]).alarms.length === 0);
  const drill = B6.rollbackDrill({ calibration: "live", context: "live" });
  ok("rollback drill demotes+restores, deletes nothing", drill.ok === true && drill.deleted === 0 && drill.restored === true);
  const st = B6.storageBudget({ predictionsBytes: 7e9, closingBytes: 1e9 });
  ok("storage budget labelled estimate + alarm", st.estimate === true && st.alarm === true && /R2/.test(st.label));
  ok("storage quiet small", B6.storageBudget({ predictionsBytes: 1e6 }).alarm === false);
  /* Odds API adapter: no key invented, budget labelled */
  const oa = B6.oddsApiClosing({});
  ok("odds api no key = disabled honest", oa.enabled === false && oa.why === "no_key" && oa.budget.creditsPerMonth === 500);
  const parsed = B6.oddsApiClosing({ key: "owner-supplied", payload: [{ home_team: "A", away_team: "B", bookmakers: [{ key: "x", markets: [{ key: "totals", outcomes: [{ name: "Over", point: 5.5, price: 1.9 }, { name: "Under", point: 5.5, price: 1.9 }] }] }] }] });
  ok("odds api parses closing check", parsed.enabled === true && parsed.rows.length === 1 && parsed.rows[0].line === 5.5);
  ok("odds api budget guard", B6.oddsApiBudget({ used: 500 }).allowed === false && B6.oddsApiBudget({ used: 10 }).allowed === true);
  /* brain proof-gated/off honest */
  ok("brain off without proof", B6.brainGate({}).serving === false && /off/i.test(B6.brainGate({}).label));
  ok("brain serves only on proof bar", B6.brainGate({ n: 500, gain: 0.01, se: 0.002, windows: 2 }).serving === true);
  ok("brain thin stays off", B6.brainGate({ n: 50, gain: 0.05, se: 0.001, windows: 2 }).serving === false);
  /* wiring present */
  const order = read("parts/ORDER-index.html");
  ok("named in ORDER", order.includes("14-ih-learning.js"));
  const price = read("parts/08-engine/03-last5-apply-gate-02.js");
  ok("calibration wired in price pass", price.includes("IHBatch6"));
  const slip = read("parts/14-auto-parlay/05-book-slip-now.js");
  ok("parlay joint not shown in slip text", !slip.includes("Product of legs"));
}
console.log(`batch6-learning: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
