/* Saved-prediction correction to LOCKED #53: tracked/shadow/learner rows saved under
   the price rule are re-evaluated on the percentage edge, price fields removed,
   correction date marked, original settlement preserved. */
import fs from "node:fs"; import vm from "node:vm";
let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log("FAIL " + m + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 300) : "")); } };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(read("parts/08-engine/16-ih-sporty-first.js"), ctx);
const G = ctx.window.IHRegradeSaved, now = Date.UTC(2027, 0, 2, 12), before = "2026-12-31T12:00:00.000Z";
ok(!!G, "regrade module exists");
/* tracked total: projection 5.7 vs line 5.5 = 0.2 goals = 3.6% < 5% need */
{ const r = G.regrade({ marketKey: "ft", side: "Over", pick: "Over 5.5", line: 5.5, lineAtPick: 5.5, projection: 5.7,
    winProbability: 0.56, confidenceGrade: "C", paid: 1.9, shadowPrice: 1.85, createdAt: before,
    resultStatus: "win", settledAt: "2027-01-01T03:00:00.000Z", manualSettledAt: "2027-01-01T03:00:00.000Z" }, { now });
  ok(!("paid" in r) && !("shadowPrice" in r) && r.correctedAt === new Date(now).toISOString(), "price removed, correction date marked", r);
  ok(r.regrade === "fail" && r.rulePass === 0 && r.confidenceGrade === "" && /passed_before_failed_now/.test(r.regradeWhy), "passed before, failed now is said", r);
  ok(r.resultStatus === "win" && r.settledAt === "2027-01-01T03:00:00.000Z" && r.wasGrade === "C", "original settlement preserved", r);
  const again = G.regrade(r, { now: now + 864e5 });
  ok(again.correctedAt === r.correctedAt, "correction idempotent", again); }
/* passing total keeps grade; handicap % of line magnitude */
{ const r = G.regrade({ marketKey: "ft", side: "UNDER", pick: "Under 6.5", line: 6.5, projection: 5.9,
    winProbability: 0.62, confidenceGrade: "B", paid: 1.8, createdAt: before }, { now });
  ok(r.regrade === "pass" && r.confidenceGrade === "B" && Math.abs(r.edgePctOfLine - 9.23) < 0.01, "passing total regraded", r);
  const h = G.regrade({ marketKey: "handicap", side: "TEAM_A", pick: "A -1.5", line: -1.5, projection: 1.2,
    edge: 8, winProbability: 0.6, confidenceGrade: "B", paid: 1.9, createdAt: before }, { now });
  ok(h.regrade === "fail" && Math.abs(h.edgeGoals + 0.3) < 1e-9, "handicap edge goals reworked, not pp edge", h); }
/* learner shadow batch: AUTO_PAUSE row failing edge leaves shadow-recovery counting; settlement stands */
{ const b = { id: "b1", capturedAtMs: Date.UTC(2026, 11, 31), markets: [
    { id: "m1", marketKey: "ft", side: "OVER", pick: "Over 5.5", originalPick: "Over 5.5", decision: "NO PLAY", gateClass: "AUTO_PAUSE",
      line: 5.5, projection: 5.7, winProbability: 0.56, confidence: "C", result: "WIN", actualValue: 7, settledAt: "2027-01-01T03:00:00.000Z",
      features: { paid: 1.9, shadowPrice: 1.8 } },
    { id: "m2", marketKey: "winner", side: "TEAM_A", pick: "HOME", decision: "PLAY", gateClass: "PLAY",
      line: null, projection: 0.4, winProbability: 0.6, confidence: "B", result: "LOSS", actualValue: -1, settledAt: "2027-01-01T03:00:00.000Z" } ] };
  const changed = G.batch(b, now);
  ok(changed && b.markets[0].gateClass === "EDGE" && b.markets[0].wasGateClass === "AUTO_PAUSE", "failed shadow row no longer counts as recovery", b.markets[0]);
  ok(b.markets[0].result === "WIN" && b.markets[0].actualValue === 7 && !("paid" in b.markets[0].features), "learner settlement preserved, nested price removed", b.markets[0]);
  ok(b.markets[1].regrade === "fail" && /winner_never/.test(b.markets[1].regradeWhy) && b.markets[1].result === "LOSS", "winner never, settlement preserved", b.markets[1]); }
/* unknown catalogue labelled; proven not-listed fails; no projection unproven */
{ const u = G.regrade({ marketKey: "ft", side: "OVER", pick: "Over 5.5", line: 5.5, projection: 6.2, winProbability: 0.65, confidenceGrade: "A", createdAt: before }, { now });
  ok(u.regradeCatalogue === "unknown_saved_row" && u.regrade === "pass", "unknown catalogue labelled", u);
  const n = G.regrade({ marketKey: "ft", side: "OVER", pick: "Over 5.5", line: 5.5, projection: 6.2, winProbability: 0.65, confidenceGrade: "A", bookable: false, createdAt: before }, { now });
  ok(n.regrade === "fail" && /not_listed_sportybet/.test(n.regradeWhy), "market not on SportyBet fails", n);
  const x = G.regrade({ marketKey: "ft", side: "OVER", pick: "Over 5.5", confidenceGrade: "B", paid: 1.9, createdAt: before }, { now });
  ok(x.regrade === "unproven_no_projection" && !("paid" in x) && x.confidenceGrade === "B", "no projection: unproven, not invented", x); }
/* wiring: tracked ensure, learner load/merge, worker strip */
ok(read("parts/10-tracked-picks/11-ensure-tracked-pick-keys.js").includes("IHRegradeSaved"), "tracked picks corrected in ensure");
ok(read("parts/12-learner/07-learner-2-al-init-03.js").includes("IHRegradeSaved.batch"), "learner batches corrected on load");
ok(read("parts/12-learner/14-learner-9-rl-pull.js").includes("IHRegradeSaved.batch"), "incoming learner batches corrected");
ok(read("parts/19-server/09-tk3-handle-get.js").includes('"shadowPrice"'), "worker strips price fields");
console.log(`saved-regrade ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
