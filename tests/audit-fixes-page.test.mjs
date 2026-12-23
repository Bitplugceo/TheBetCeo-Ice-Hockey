/* The faults fixed on 23 December 2026 (LOCKED-NOTES.md), run in the real page: saved picks, the backup, the learner's spare storage, rebuilt games. Synthetic data, every request is aborted. */
import http from "node:http"; import fs from "node:fs"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"); let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const srv = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(html); }); await new Promise((f) => srv.listen(0, "127.0.0.1", f)); const home = "http://127.0.0.1:" + srv.address().port + "/";
const browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on("dialog", (d) => d.accept()); page.on("pageerror", (e) => errors.push(String(e && e.message || e)));
const DAY = 864e5, T0 = Math.floor((Date.now() - 20 * DAY) / 6e4) * 6e4;
const batch = (id, o = {}) => { const t = o.t || T0, m = (k, v) => ({ id: id + k, marketKey: k, side: "OVER", line: 5.5, result: "WIN", actualValue: v, settledAt: new Date(t + 3 * 36e5).toISOString() });
  return { id, league: "ih_234", eventId: o.ev || "9001", eventIdVerified: true, eventIdentityVerified: true, eventDateVerified: true, eventDateMs: t, capturedAtMs: t - 36e5 * 2, teamAName: o.a || "Alpha", teamBName: o.b || "Beta", roleA: "home", homeTeam: o.a || "Alpha", awayTeam: o.b || "Beta", fixtureMeta: { tournamentId: "234" }, markets: [m("team_a", o.x == null ? 4 : o.x), m("team_b", o.y == null ? 2 : o.y)] }; };
await page.addInitScript((spare) => { try { if (!sessionStorage.getItem("started")) { sessionStorage.setItem("started", "1"); localStorage.setItem("IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", JSON.stringify(spare)); } } catch (_e) {} }, [batch("spare1")]);
await page.route("**/*", (r) => (r.request().url().startsWith(home) ? r.continue() : r.request().url().includes("/lock/v1/check") ? r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: '{"configured":true,"valid":true}' }) : r.abort()));
await page.goto(home); await page.waitForFunction(() => window.ihDurable && window.ihALGetState && window.ihOmega && typeof mergeTrackerActivePicks === "function", null, { timeout: 60000 }); await page.waitForTimeout(6000);
/* the learner's spare storage */
const spare = await page.evaluate(() => ({ in: window.ihALGetState().batches.some((b) => b.id === "spare1"), left: localStorage.getItem("IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") }));
ok("runs kept in the spare storage are taken over at the start, and the spare copy is cleared", spare.in && !spare.left, spare);
/* saved picks */
const P = await page.evaluate(async () => {
  const at = (h) => new Date(Date.now() + h * 36e5).toISOString(), mk = (id, o) => Object.assign({ pickId: "p" + id, eventId: "e" + id, league: "nhl", marketKey: "ft", side: "OVER", line: 5.5, pick: "OVER 5.5", homeTeam: "H" + id, awayTeam: "A" + id, eventDate: at(-5), createdAt: at(-30), resultStatus: "pending" }, o);
  const old = mk(1, { resultStatus: "win", settledAt: at(-2), actualScore: "4 - 3" }), out = {};
  out.reopened = mergeTrackerActivePicks([mk(1, { manualReopenedAt: at(-1) })], [], [old], []).length; out.stale = mergeTrackerActivePicks([mk(1)], [], [old], []).length;
  AppState.tracker.state.activePicks = [mk(2, { gameScore: { a: 4, b: 3, regA: 3, regB: 3 } })]; AppState.tracker.state.archivedPicks = [];
  await applyManualSettlementToTrackedPick(ensureTrackedPickKeys(AppState.tracker.state.activePicks[0]).signature, "loss", { actualScore: "2 - 1" }); const s = AppState.tracker.state.activePicks.concat(AppState.tracker.state.archivedPicks).find((p) => p.pickId === "p2"); out.score = s && s.gameScore;
  AppState.tracker.state.activePicks = [mk(3, { eventDate: at(5) }), mk(4, { eventDate: at(6) })]; AppState.tracker.state.archivedPicks = []; await saveTrackerStateToLocal();
  /* the storage does not answer while the page opens: the empty list of this page must not go over the saved picks */
  const real = _ihIdbTx; _ihIdbTx = () => Promise.reject(new Error("slow")); await loadTrackerStateFromLocal().catch(() => null); _ihIdbTx = real; out.unsure = g_trackerReadUnsure;
  AppState.tracker.state = normalizeTrackerState({ activePicks: [mk(5, { eventDate: at(7) })], archivedPicks: [], deletedSignatures: [] }); await saveTrackerStateToLocal(); out.after = ((await loadTrackerStateFromLocal()) || { activePicks: [] }).activePicks.map((p) => p.pickId).sort().join();
  document.getElementById("apMultiN") && (document.getElementById("apMultiN").value = "6"); clearAll(); out.box = (document.getElementById("apMultiN") || {}).value;
  out.badge = ihDqChipHtml({ dataQuality: ihDataQuality({ sampleTier: "full", hasH2H: true }) }).replace(/<[^>]+>/g, "").trim(); return out;
}).catch((e) => ({ error: String(e) }));
ok("a pick set back to open stays open; an old open copy does not come back", P.reopened === 1 && P.stale === 0, P);
ok("a score typed by hand also corrects the saved game score", P.score && P.score.regA === 2 && P.score.regB === 1, P.score);
ok("a storage that does not answer cannot empty the saved picks", P.unsure === true && P.after === "p3,p4,p5", P);
ok("Clear leaves the Auto Parlay box alone", P.box === "6", P.box); ok("the quality badge shows", P.badge === "DQ H", P.badge);
/* games rebuilt from the learner's own runs */
const R = await page.evaluate(async ([list]) => {
  const S = window.ihALGetState(), wait = async () => { for (let i = 0; i < 100; i++) { const r = window.ihOmega.recoveryState(); if (r && r.status === "COMPLETE" && !r.pending && Number(r.sourceRecords) === S.batches.length) break; await new Promise((f) => setTimeout(f, 100)); } };
  S.batches.length = 0; list.forEach((b) => S.batches.push(b)); await window.ihOmega.recoverHistory(true); await wait(); const f = window.ihOmega._internals.loadFacts(true), g = f.games.filter((x) => /^learner:/.test(x.id)), raw = JSON.parse(window.ihDurable.getBig("IH_TEAM_RESULTS_V1") || localStorage.getItem("IH_TEAM_RESULTS_V1") || "{}");
  const st = typeof raw === "object" && raw.games ? raw : null; return { n: g.length, state: window.ihOmega.recoveryState(), stored: st && Object.keys(st.games).length, short: window.ihOmega.resolveTeam("Gamma", "234"), full: window.ihOmega.resolveTeam("Gamma Juniors", "234") };
}, [[batch("b1"), batch("b2", { t: T0 + 10 * 6e4 }), batch("c1", { ev: "9002", a: "Gamma Juniors", b: "Delta", t: T0 + DAY }), batch("c2", { ev: "9003", a: "Gamma Juniors", b: "Beta", t: T0 + 2 * DAY }), batch("c3", { ev: "9004", a: "Gamma Juniors", b: "Alpha", t: T0 + 3 * DAY })]]).catch((e) => ({ error: String(e) }));
ok("a game whose start moved is one game", Number(R.state && R.state.recoveredGames) === 4, R);
ok("a short name is not taken for the junior team; the full name is found", !R.short && !!R.full, [R.short, R.full]);
ok("no error in the page", errors.length === 0, errors);
await browser.close(); srv.close(); console.log((fail ? "FAIL" : "PASS") + " audit fixes: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
