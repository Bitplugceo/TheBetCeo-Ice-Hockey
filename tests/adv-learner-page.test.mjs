import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* IH-ADV-V1 learner side, in the real page: the special-teams blend goes live only when it cuts the goal error on
   later unseen games, every settled game counts (with or without a line or a price), a live weight is switched off when
   later games show harm, the setting survives the learner base, and the learner page shows it. Synthetic records only;
   every network request is answered by a fake or aborted. Run: node tests/adv-learner-page.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", async (r) => {
  const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (!/workers\.dev/.test(u)) return r.abort();
  const url = new URL(u), J = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  if (url.pathname === "/lock/v1/check") return J({ ok: true, configured: false, valid: true });
  return r.abort();
});
await page.addInitScript(serverSaysUnlocked, true); await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(3500);

/* 240 settled games. "good": the special-teams projection is where the goals land, the model's own is 0.6 off.
   Half of the games have no line and none has a price: they still count. */
const R = await page.evaluate(async () => {
  const now = Date.now(), H = 3600e3;
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const make = (n, kind, t0, tag) => Array.from({ length: n }, (_, i) => {
    const ev = now - t0 + i * 2 * H, truth = 5 + (rnd() - 0.5) * 2, noise = (rnd() - 0.5) * 0.4;
    const advP = kind === "good" ? truth + noise : truth + (rnd() < 0.5 ? 1.2 : -1.2), base = truth + (rnd() < 0.5 ? 0.6 : -0.6);
    const actual = Math.round(truth + noise * 0.5);
    return { id: "IHAL-adv-" + tag + i, league: "ih_234", eventId: tag + i, eventKey: tag + i, eventDateMs: ev, eventDate: new Date(ev).toISOString(), capturedAtMs: ev - 3 * H,
      eventDateVerified: true, eventIdVerified: true, eventIdentityVerified: true, roleA: "home", homeTeam: "H" + i, awayTeam: "A" + i, teamAName: "H" + i, teamBName: "A" + i, fixtureMeta: { tournamentId: "234" },
      markets: [{ id: "IHAL-adv-" + tag + i + "|ft|0", marketKey: "ft", formula: IHFormula.ID + "/test", line: i % 2 ? 5.5 : null, projection: base, baseProjection: base, side: "OVER", pick: "NO PLAY", decision: "NO PLAY",
        result: i % 2 ? (actual > 5.5 ? "LOSS" : "WIN") : "OBSERVED", actualValue: actual, settledAt: new Date(ev + 3 * H).toISOString(), odds: null,
        features: { ihAdvProjection: advP, ihAdvBase: base, ihAdvCorrection: 0, ihAdvW: 0 } }] };
  });
  const st0 = await window.ihLearnerBase.addBatches(make(240, "good", 900 * H, "g"));
  window.ihLearnerBase.finishLoad();
  const st = window.ihALGetState(); st.mode = "GUARD";
  const tr = await window.ihLearnerBase.train();
  const s1 = window.ihALGetState(), t1 = (s1.lastTrainingSummary.projectionTests || {})["advanced:ft"] || {};
  const live = { w: window.ihALAdvWeight("ft"), m: JSON.parse(JSON.stringify(s1.advModels.ft || null)), test: t1, log: s1.changes.filter((c) => c.type === "ADVANCED_STATS_VALIDATED").length, other: window.ihALAdvWeight("team_a") };
  /* a weight proven with another formula counts as none */
  const kept = st.advModels.ft.formula; window.ihALGetState().advModels.ft.formula = "0.old"; const oldW = window.ihALAdvWeight("ft"); window.ihALGetState().advModels.ft.formula = kept;
  /* owner off switch */
  localStorage.setItem("IH_LEARNER_OWNER_OFF", "1"); const offW = window.ihALAdvWeight("ft"); localStorage.removeItem("IH_LEARNER_OWNER_OFF");
  /* the base carries it */
  const exp = window.ihLearnerBase.prepareExport(); const expAdvNow = !!(exp.meta && exp.meta.advModels && exp.meta.advModels.ft && exp.meta.advModels.ft.enabled);
  const glanceLive = window.ihLearnGlance ? window.ihLearnGlance.html() : "";
  /* later games show harm: switched off with a 7-day cool-down */
  const since = s1.advModels.ft.sinceMs;
  const harm = make(60, "bad", -1, "b").map((b, i) => { b.eventDateMs = since + (i + 1) * 3600e3; b.capturedAtMs = b.eventDateMs - 3 * 3600e3; b.markets[0].settledAt = new Date(b.eventDateMs + 3 * 3600e3).toISOString(); return b; });
  await window.ihLearnerBase.addBatches(harm); window.ihLearnerBase.finishLoad();
  await window.ihLearnerBase.train();
  const s2 = window.ihALGetState();
  const glanceAfter = window.ihLearnGlance ? window.ihLearnGlance.html() : "";
  return { kept, oldW, expKeys: Object.keys(exp.meta || {}).join(), expFt: JSON.stringify(exp.meta && exp.meta.advModels), st0, tr, live, offW, expAdv: expAdvNow, glanceLive: /Advanced stats<\/span><b>LIVE/.test(glanceLive) && /ft w=/.test(glanceLive), after: { w: window.ihALAdvWeight("ft"), m: s2.advModels.ft, rb: s2.changes.filter((c) => c.type === "ADVANCED_STATS_ROLLBACK").length }, glanceAfter: /Advanced stats<\/span><b>TESTING/.test(glanceAfter) };
});
ok("240 synthetic records loaded", R.st0 && R.st0.added === 240, JSON.stringify(R.st0));
ok("a better special-teams projection is proven and goes live", R.live.w > 0 && R.live.m && R.live.m.enabled === true, JSON.stringify(R.live));
ok("games without a line or a price counted (240 used)", R.live.test.n === 240, JSON.stringify(R.live.test));
ok("the change is written to the learner's change log", R.live.log === 1);
ok("markets with no records stay off", R.live.other === 0);
ok("the weight carries its formula, and counts for that formula only", R.kept && R.oldW === 0, R.kept + " " + R.oldW);
ok("the owner's learner-off switch turns it off", R.offW === 0);
ok("the learnt weight is saved in the learner base", R.expAdv === true, R.expKeys + " " + R.expFt);
ok("later games doing worse switch it off again", R.after.w === 0 && R.after.m && R.after.m.enabled === false && R.after.m.cooldownUntil > Date.now() && R.after.rb === 1, JSON.stringify(R.after));
ok("'At a glance' shows the special-teams weight while it is live", R.glanceLive === true);

/* a projection that is no better is never switched on */
const page2 = await browser.newPage(); page2.on("pageerror", (e) => errors.push(String(e)));
await page2.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort()));
await page2.addInitScript(serverSaysUnlocked, true); await page2.goto("file://" + path.join(__dirname, "..", "index.html"));
await page2.waitForTimeout(3500);
const R2 = await page2.evaluate(async () => {
  const now = Date.now(), H = 3600e3; let seed = 11; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const rows = Array.from({ length: 240 }, (_, i) => { const ev = now - 900 * H + i * 2 * H, truth = 5 + (rnd() - 0.5) * 2, base = truth + (rnd() - 0.5) * 0.3, adv = truth + (rnd() < 0.5 ? 1.5 : -1.5);
    return { id: "IHAL-advn-" + i, league: "ih_234", eventId: "n" + i, eventKey: "n" + i, eventDateMs: ev, capturedAtMs: ev - 3 * H, eventDateVerified: true, eventIdVerified: true, eventIdentityVerified: true, roleA: "home", teamAName: "H", teamBName: "A", homeTeam: "H", awayTeam: "A", fixtureMeta: { tournamentId: "234" },
      markets: [{ id: "IHAL-advn-" + i + "|ft|0", marketKey: "ft", formula: IHFormula.ID + "/test", line: 5.5, projection: base, baseProjection: base, pick: "NO PLAY", decision: "NO PLAY", result: "WIN", actualValue: Math.round(truth), settledAt: new Date(ev + 3 * H).toISOString(), features: { ihAdvProjection: adv, ihAdvBase: base, ihAdvCorrection: 0 } }] }; });
  await window.ihLearnerBase.addBatches(rows); window.ihLearnerBase.finishLoad(); window.ihALGetState().mode = "GUARD";
  await window.ihLearnerBase.train();
  const s = window.ihALGetState(); return { w: window.ihALAdvWeight("ft"), t: (s.lastTrainingSummary.projectionTests || {})["advanced:ft"] };
});
ok("a worse special-teams projection is not used", R2.w === 0 && R2.t && R2.t.status === "HOLDOUT_FAILED", JSON.stringify(R2));
ok("after the rollback 'At a glance' reads TESTING again", R.glanceAfter === true);
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log((fail ? "FAILED " : "ok ") + pass + "/" + (pass + fail));
if (fail) process.exit(1);
