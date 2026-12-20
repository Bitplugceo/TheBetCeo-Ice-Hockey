/* IH-EVIDENCE-POOLED-V1: the pooled per-market threshold test (inline Evidence Engine in index.html) promotes a real,
   planted edge and refuses noise. Synthetic records only (seeded). Run: node tests/evidence-pooled.test.mjs */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const tag = '<script id="ih-evidence-engine-v1">', a = html.indexOf(tag) + tag.length, b = html.indexOf("</script>", a);
const mod = { exports: {} }; new Function("module", "exports", html.slice(a, b))(mod, mod.exports); const E = mod.exports;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function make(n, seed, cut, pHi) {
  const r = rng(seed), leagues = [["nhl", 0.4], ["khl", 0.5], ["shl", 0.6], ["ahl", 0.45], ["del", 0.55]], out = [], t0 = Date.UTC(2026, 6, 1);
  for (let i = 0; i < n; i++) {
    const [lg, thr] = leagues[i % 5], rel = r() * 3, sgn = r() < 0.5 ? 1 : -1, edge = rel * thr, win = r() < (rel >= cut ? pHi : 0.5);
    const over = sgn > 0, /* ice hockey saves the edge toward the picked side: positive for Overs and Unders */ actual = (over === win) ? 7 : 4, ev = t0 + i * 3600e3;
    out.push({ id: "g" + i, league: lg, eventId: String(1000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + lg, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: "A" + i, teamBName: "B" + i,
      markets: [{ marketKey: "ft", line: 5.5, side: over ? "OVER" : "UNDER", edge: edge, baseThreshold: thr, decision: rel >= 1 ? "PLAY" : "NO PLAY", odds: null, result: win ? "WIN" : "LOSS", actualValue: actual }] });
  }
  return out;
}
const at = Date.UTC(2026, 11, 20);
{
  const rep = E.runAll(make(2000, 7, 1.2, 0.82), { promotions: null, nowMs: at });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status === "VALIDATED", "planted edge (82% above 1.2x, no prices): VALIDATED " + JSON.stringify(ex && { s: ex.status, c: ex.chosenThreshold, v: ex.validation, r: ex.reasons }));
  ok(ex && ex.priceBasis === "REFERENCE_1.80_ONLY", "unpriced records valued at the 1.80 reference: " + (ex && ex.priceBasis));
  const pe = rep.promotions && rep.promotions.entries["thrmult:ALL|ft"];
  ok(pe && pe.state === "CANARY" && pe.previous === 1, "promoted to CANARY as thrmult: " + JSON.stringify(pe && { s: pe.state, v: pe.value }));
}
{
  const rep = E.runAll(make(2000, 11, 1.2, 0.5), { promotions: null, nowMs: at });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "pure noise: not validated (" + (ex && ex.status) + ")");
}
{
  const rep = E.runAll(make(2000, 13, 1.2, 0.54), { promotions: null, nowMs: at });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "54% loses at the 1.80 reference (break-even 55.6%): not validated (" + (ex && ex.status) + ")");
}
{ /* IH-EVIDENCE-SIDE-V1: an Under with a positive (side-relative) edge that stayed under wins */
  const row = { line: 5.5, actual: 4, edge: 0.6, side: "UNDER", market: "ft" };
  ok(E.sideOutcome(row) === "WIN", "Under 5.5, edge +0.6, final 4: WIN (was graded as an Over loss)");
  ok(E.sideOutcome(Object.assign({}, row, { actual: 7 })) === "LOSS", "Under 5.5, final 7: LOSS");
  ok(E.sideOutcome({ line: 5.5, actual: 7, edge: 0.4, side: "OVER", market: "ft" }) === "WIN", "Over 5.5, final 7: WIN"); }
{ const s = E.slimBatch(make(1, 1, 1.2, 0.7)[0]); ok(s.slimV === E.SLIM_VERSION && s.markets[0].baseThreshold > 0, "slimBatch keeps baseThreshold"); }
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
