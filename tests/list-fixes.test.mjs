/* Checks for the fixes made from the owner's list of 2,475 issues ("Audit issue N" in LOCKED-NOTES.md). Made-up data only, nothing is sent anywhere. */
/* LOCKED NOTE #416 (LOCKED #416): issue 1, no zoom on a tap. */
/* LOCKED NOTE #415 (LOCKED #415): issue 78, a training started by hand. */
/* LOCKED NOTE #414 (LOCKED #414): issue 77, an empty entry in the learner's storage. */
/* LOCKED NOTE #413 (LOCKED #413): issue 76, predictions made while the learner's storage opens. */
/* LOCKED NOTE #412 (LOCKED #412): issue 75, the settings on the learner page. */
/* LOCKED NOTE #411 (LOCKED #411): issue 72, a ratings file without a day. */
/* LOCKED NOTE #410 (LOCKED #410): issue 70, a slow storage does not cost the saved tracker. */
/* LOCKED NOTE #409 (LOCKED #409): issue 68, a part the server forgot. */
/* LOCKED NOTE #408 (LOCKED #408): issue 67, the cleaned pick list is kept after a save. */
/* LOCKED NOTE #407 (LOCKED #407): issue 66, the warning over the last-10 boxes. */
/* LOCKED NOTE #406 (LOCKED #406): issue 63, today's fault and tomorrow's list. */
/* LOCKED NOTE #405 (LOCKED #405): issue 61, the home total of the first half. */
/* LOCKED NOTE #404 (LOCKED #404): issue 60, periods typed by hand. */
/* LOCKED NOTE #403 (LOCKED #403): issue 58, one tracker refresh at a time. */
/* LOCKED NOTE #402 (LOCKED #402): issue 55, the size of a parcel in bytes. */
/* LOCKED NOTE #401 (LOCKED #401): issue 54, many deleted picks. */
/* LOCKED NOTE #400 (LOCKED #400): issue 53, the full details of a pick are sent later. */
/* LOCKED NOTE #399 (LOCKED #399): issue 50, a bet that was given back is no result. */
/* LOCKED NOTE #398 (LOCKED #398): issue 48, a live check that was put aside. */
/* LOCKED NOTE #397 (LOCKED #397): issue 46, a team search that fails. */
/* LOCKED NOTE #396 (LOCKED #396): issue 45, an empty entry in the pick list. */
/* LOCKED NOTE #395 (LOCKED #395): issue 44, a pick with a number as date. */
/* LOCKED NOTE #394 (LOCKED #394): issue 43, no line is not line 0. */
/* LOCKED NOTE #393 (LOCKED #393): issue 42, an unknown chance has no grade. */
/* LOCKED NOTE #392 (LOCKED #392): issue 41, of two copies the one with the result. */
/* LOCKED NOTE #391 (LOCKED #391): issue 40, a pick that moves to a better line. */
/* LOCKED NOTE #390 (LOCKED #390): issue 39, emptying the team box stops the search. */
/* LOCKED NOTE #389 (LOCKED #389): issue 38, clearing a team. */
/* LOCKED NOTE #388 (LOCKED #388): issue 37, the word beside a team. */
/* LOCKED NOTE #387 (LOCKED #387): issue 36, names of the period boxes. */
/* LOCKED NOTE #386 (LOCKED #386): issue 35, a line range of zero. */
/* LOCKED NOTE #385 (LOCKED #385): issue 34, a blocked copy of the log. */
/* LOCKED NOTE #384 (LOCKED #384): issue 33, a pick that was taken back. */
/* LOCKED NOTE #383 (LOCKED #383): issue 32, grade and data size as plain text. */
/* LOCKED NOTE #382 (LOCKED #382): issue 30, the words of the health panel. */
/* LOCKED NOTE #381 (LOCKED #381): issue 29, a save that was given up. */
/* LOCKED NOTE #380 (LOCKED #380): issue 28, two saved copies with the same time. */
/* LOCKED NOTE #379 (LOCKED #379): issue 27, a start that waits for the old names. */
/* LOCKED NOTE #378 (LOCKED #378): issue 23, rest days of the team before. */
/* LOCKED NOTE #377 (LOCKED #377): issue 16, a finished game without a score has no winner. */
/* LOCKED NOTE #376 (LOCKED #376): issue 15, the highest and lowest period of earlier meetings. */
/* LOCKED NOTE #375 (LOCKED #375): issue 13, the battery of Engine Health. */
/* LOCKED NOTE #374 (LOCKED #374): issue 12, the big table on a phone. */
/* LOCKED NOTE #373 (LOCKED #373): issue 10, the red box in the dark. */
/* LOCKED NOTE #372 (LOCKED #372): issue 9, only text goes back from a backup. */
/* LOCKED NOTE #371 (LOCKED #371): issue 8, a backup holds only its own engine. */
/* LOCKED NOTE #370 (LOCKED #370): issue 7, a big value that can not be saved keeps its older copy. */
/* LOCKED NOTE #369 (LOCKED #369): issue 6, one look at the databases is enough. */
/* LOCKED NOTE #368 (LOCKED #368): issue 4, the move of old names is finished before it is marked done. */
/* LOCKED NOTE #367 (LOCKED #367): issue 3, thrown-away settings stay away. */
/* LOCKED NOTE #366 (LOCKED #366): issue 2, a day that does not exist. */
import fs from "node:fs";
const file = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const html = file("index.html");
let good = 0, bad = 0;
const ok = (what, cond) => { cond ? good++ : bad++; if (!cond) console.log("FAIL " + what); };
const same = (what, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); ok(what + (a === b ? "" : " (got " + a + ", wanted " + b + ")"), a === b); };
/* the text of a function as it stands in the page (n: the how-manieth of that name) */
function text(name, n = 0) {
  const re = new RegExp("(?:async\\s+)?function\\s+" + name + "\\s*\\(", "g"); let m; for (let i = 0; i <= n; i++) m = re.exec(html);
  if (!m) throw new Error("no function " + name);
  for (let i = html.indexOf("}", m.index); i > 0; i = html.indexOf("}", i + 1)) { const t = html.slice(m.index, i + 1); try { new Function("return (" + t + "\n)"); return t; } catch (_e) { if (i - m.index > 90000) break; } }
  throw new Error("no end of function " + name);
}
/* the functions, with stand-ins for what they use */
function use(names, stand = {}) { return new Function(...Object.keys(stand), names.map((n) => text(n)).join("\n") + "\nreturn {" + names.join(",") + "};")(...Object.values(stand)); }
/* a page with boxes that are made when they are asked for */
function boxes(start = {}) { const m = new Map(); const el = (id) => { if (!m.has(id)) m.set(id, { id, value: start[id] ?? "", textContent: "", innerHTML: "", style: {}, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {} }, parentElement: { style: {} }, children: [], appendChild(c) { this.children.push(c); }, addEventListener() {}, remove() { m.delete(id); } }); return m.get(id); }; return { getElementById: el, createElement: () => ({ dataset: {}, style: {}, addEventListener() {} }), querySelectorAll: () => [], body: { classList: { add() {}, remove() {} } }, all: m }; }
const has = (t, f = html) => f.includes(t);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* the battery is an inline element: without "block" its width is ignored; the big table is small on a phone */
{ const css = html;
  ok("the battery fill is a block", /\.engine-battery-fill \{\s*display: block;/.test(css));
  const at = css.indexOf(".tracker-analytics-table.tracker-gods-eye-table {"); ok("the phone size of the big table wins over the common one", at > 0 && /max-width: 560px/.test(css.slice(css.lastIndexOf("@media", at), at)) && /font-size: 8\.5px/.test(css.slice(at, at + 200))); }
ok("no zoom on a tap", /<meta[^>]*maximum-scale=1/.test(html));

/* dates that do not exist */
{ const { ihToDate12: d, safeParseDate: s } = use(["ihToDate12", "safeParseDate"]);
  ok("31 February is no date, with and without an hour", d("2026-02-31") === null && d("2026-02-31T10:00:00Z") === null && s("2026-02-31T10:00:00Z") === 0 && s("2026-02-31") === 0);
  ok("a real date is read as before", d("2028-02-29T10:00:00Z").getTime() === Date.UTC(2028, 1, 29, 10) && s("2028-02-29T10:00:00Z") === Date.UTC(2028, 1, 29, 10) && s(1767225600) === 1767225600000);
  const { getTrackerPickStamp: st } = use(["safeParseDate", "getTrackerPickStamp"]);
  same("a pick with a number as date has its place in the row", [st({ createdAt: 1767225600000 }), st({ createdAt: "2026-01-01T00:00:00Z" }), st({})], [1767225600000, Date.UTC(2026, 0, 1), 0]);
  const { getPendingActivePickCount: n } = use(["safeParseDate", "getPendingActivePickCount"], { bbTrackerStatusCategory: (p) => (p ? "pending" : "unknown") });
  ok("an empty entry does not stop the count", n({ activePicks: [null, { eventDate: Date.now() + 1000 }] }) >= 1); }
/* no line is not line 0 */
{ const { trackedLineSegment: l } = use(["ihStrictFinite", "trackedLineSegment"]);
  same("an empty line is no line", [l({ openLine: "", line: 5.5 }), l({ openLine: false, line: 5.5 }), l({ line: [] }), l(null), l({ line: 0 }), l({ openLine: 6.5, line: 5.5 }), l({ line: "5.50" })], ["5.5", "5.5", "noline", "noline", "0", "6.5", "5.5"]); }
/* a pick that was taken back shows nothing of the old one */
{ const { forcePickNoPlayWithNote: f } = use(["forcePickNoPlayWithNote"]); const p = f({ pick: "Over 5.5", predictionText: "Over 5.5", confidence: "A", confidenceGrade: "A", confidenceDisplay: "A", isLock: true }, "why");
  same("a pick that was taken back keeps no grade and no old text", [p.pick, p.predictionText, p.confidence, p.confidenceGrade, p.confidenceDisplay, p.isLock, p.whyPick], ["NO PLAY", "NO PLAY", null, null, null, false, "why"]); }
ok("a line of 0 or less is named for what it is", has('"Market range endpoints must be greater than zero"') && !has("endpoints are not finite numbers"));
/* the backup file */
{ const skip = new Function("return " + /var OTHER_ENGINE = (\/.*\/);/.exec(html)[1])();
  ok("a backup of one engine holds nothing of another one", ["FB_A", "BKARCH_1", "AF_X", "TN_X", "BZ_X"].every((k) => skip.test(k)) && skip.test("IH_PHONE_ROOM_V1") && !skip.test("IH_TRACKED_PICKS"));
  ok("a value that is no text is refused when a backup is put back", /if \(typeof data\.ls\[k\] !== "string"\) \{\s*fails\+\+;\s*return;/.test(html)); }
/* searching a team */
{ const doc = boxes(), log = []; let give; const S = { document: doc, normalizeTeamName: (x) => String(x).toLowerCase(), g_lastFetchedTeams: { A: "", B: "" }, clearAutoFill() {}, setStatusText() {}, setFetchAuditIssues() {}, resetResultsTable() {}, selectedTeamIds: {}, validateFetchSection() {}, closeDrop: (id) => { doc.getElementById(id).style.display = "none"; }, isAutoFetchLeague: () => true, isEspnAutoFetchLeague: () => true, g_teamSearchControllers: {}, fetchLeagueTeamCatalog: () => new Promise((yes, no) => { give = { yes, no }; }), highlight: (x) => x, selectTeam() {}, console: { error: (x) => log.push(x) }, activeDropTeam: "" };
  const { onTeamInput: f } = use(["onTeamInput"], S), box = doc.getElementById("teamAName"), drop = doc.getElementById("dropA"); doc.getElementById("leagueSelect").value = "x";
  box.value = "abc"; const first = f("A"), g1 = give; box.value = ""; await f("A"); g1.yes([{ name: "abc", id: 1 }]); await first;
  ok("an emptied box stays closed when the old search comes in", drop.style.display === "none");
  drop.style.display = "block"; box.value = "abd"; const second = f("A"); give.no(new Error("down")); await second;
  ok("a search that fails closes the names of the search before", drop.style.display === "none" && log.length === 1); }
/* bets that were given back */
{ const rows = [{ eventId: "g1", league: "l", marketKey: "ft", resultStatus: "push", actualScore: "VOID", s: 9 }, { eventId: "g1", league: "l", marketKey: "team_a", resultStatus: "win", s: 1 }];
  const { buildBestPickOnlyShadowExperiment: f } = use(["buildBestPickOnlyShadowExperiment"], { TableView: { isVoid: (p) => /^void$/i.test(String(p.actualScore || "")) }, getBestPickShadowSortScore: (p) => p.s, getTrackedPickEdgeAbsPoints: () => 0, buildSettledPickRecord: (l) => ({ wins: l.filter((p) => p.resultStatus === "win").length, n: l.length }) });
  same("a bet that was given back does not take the place of a real one", f(rows).rows.map((r) => [r.wins, r.n]), [[1, 1], [1, 1]]);
  const t = text("rebuildTrackerStats"); ok("nor a place in the last 30", /_settledForDivergence = all\.filter\([\s\S]{0,140}!TableView\.isVoid\(p\)/.test(t) && /_settledSorted = _settledForDivergence\.slice\(\)/.test(t)); }
/* one refresh at a time, also when the first one is slow */
{ const t = text("refreshTrackerInBackground"); let run = 0, most = 0, now = 0; const W = {}; const slow = async () => { run++; most = Math.max(most, run); await wait(60); run--; };
  const quick = t.replace(/25e3|25000/, "10").replace(/9e4|90000/, "10").replace(/3e4|30000/, "10");
  const make = new Function("window", "slow", "wait", "let g_trackerDeleteInFlight=false,g_manualSettleInFlight=false,g_refreshTrackedPicksInFlight=false;const g_trackerState={activePicks:[]},g_liveGameStatus=new Map();function queueTrackerFollowupRefresh(){} function hydrateTrackedPicks(){return Promise.resolve();} const refreshTrackedPickResults=slow; function forceTrackerSaveNow(){return Promise.resolve();} function engineDebug(){} function scheduleLiveClockPoll(){} function renderTrackedPicks(){}\n" + quick + "\nreturn { f: refreshTrackerInBackground, busy: () => g_refreshTrackedPicksInFlight };");
  const o = make(W, slow, wait); await o.f(); ok("the refresh is still busy while its slow work runs", o.busy() === true); await o.f(); await wait(80); ok("no second refresh ran beside it", most === 1 && o.busy() === false); }
/* the learner: nothing is lost when its storage does not open */
{ const t = text("ihALInit"); ok("what was caught while the storage opened stays in the row until it is written", (t.match(/ihALPendingWrites\.forEach\(b => \{ const ix/g) || []).length === 2 && (t.match(/ihALPendingWrites\.splice\(0\)/g) || []).length === 1);
  ok("an empty entry of the storage is left out at every way in", (t.match(/\.filter\(b => b && b\.id && !ihALGone\.has/g) || []).length === 3); }
{ const calls = []; const o = new Function("calls", "setTimeout", "clearTimeout", "let ihALLastTrainingTimer=null,ihALTrainingNextForce=false;const g_ihAL={};function ihALSaveMeta(){} function ihALTrainAll(f){calls.push(f);return Promise.resolve();}\n" + text("ihALScheduleTraining", 0) + "\nreturn ihALScheduleTraining;")(calls, (f) => { calls.next = f; return 1; }, () => {});
  o(true); o(); calls.next(); o(); calls.next(); same("a training asked for by hand is not lost when it is planned again", calls.slice(), [true, false]);
  ok("nor when another one runs", (html.match(/ihALTrainingRerunForce = ihALTrainingRerunForce \|\| !!force;/g) || []).length === 2); }
/* the saved copy of the tracker */
{ const t = text("ihTk3CacheRead"), run = async (err, rec) => { let gone = 0; const tx = async (mode, w) => { if (mode === "readwrite") { gone++; return null; } if (err) throw new Error(err); return rec; };
    const f = new Function("tx", "const _ihIdbTx=tx,g_ihTk3Stats={};function ihTk3CacheKey(){return 'k';} function getTrackerUserKey(){return 'me';} function trackerDebug(){}\n" + t + "\nreturn ihTk3CacheRead;")(tx); const r = await f(); return [r, gone]; };
  same("a slow storage does not cost the saved copy", await run("IndexedDB readonly timeout"), [null, 0]); same("a damaged copy is thrown away", await run("", { v: 1, user: "me", chunks: { "a:1": { rev: 1, text: "{" } } }), [null, 1]); }
{ const t = text("_ihIdbTx"); ok("a save that was given up is really stopped", t.indexOf("let tx;") < t.indexOf("setTimeout") && /if \(tx\) tx\.abort\(\)/.test(t)); }

/* names of the first weeks of this engine */
{ const at = html.indexOf('/^(IH_LOCKED_CONFIG_V1$|'), a = html.lastIndexOf("<script", at), b = html.indexOf("</script>", at), code = html.slice(html.indexOf(">", a) + 1, b);
  const go = (start, broken) => { const m = new Map(Object.entries(start)); const ls = { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (broken && k === broken) throw new Error("full"); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; const W = { localStorage: ls }; W.window = W; try { new Function("window", "localStorage", "indexedDB", "document", code)(W, ls, undefined, { addEventListener() {}, documentElement: {} }); } catch (e) { return String(e); } return m; };
  const m = go({ IH_LOCKED_CONFIG_V1: "old", IH_BB_LOCKED_CONFIG_V1: "old", IH_LOCKED_CONFIG_V1_NOTE: "mine", IH_BB_TRACK: "x" });
  ok("a setting that was thrown away does not come back from its second copy", m instanceof Map && !m.has("IH_LOCKED_CONFIG_V1") && m.get("IH_TRACK") === "x"); ok("a name that only begins the same stays", m instanceof Map && m.get("IH_LOCKED_CONFIG_V1_NOTE") === "mine");
  const n = go({ IH_BB_TRACK: "x" }, "IH_TRACK"); ok("a copy that failed is tried again at the next start", n instanceof Map && !n.has("IH_STORAGE_NAMESPACE_VERSION") && m.has("IH_STORAGE_NAMESPACE_VERSION"));
  ok("the second look at all databases is gone", (code.match(/listDbNames\(\)/g) || []).length === 2); }
ok("a big value that can not be packed keeps its older copy", has('st.error = "ls_write_failed"') && !has("try { lsSet(k, c); } catch (_e) { try { origRem.call(ls, k); }"));
ok("the red box can be read in the dark", has("body.dark-mode input.last10-short-field{"));
/* the battery of Engine Health */
{ const go = (wins, losses) => { const d = boxes(); use(["ihRenderTrackerSummaryHeader"], { document: d, ihSrcFilterHtml: () => "", ihTrackerSummarySnapshot: () => ({ wins, losses }), TableView: { counts: () => "" }, g_ihTrackerSyncError: null }).ihRenderTrackerSummaryHeader(); return [d.getElementById("engineHealthBatteryWrap").style.display, d.getElementById("enginePerfFill").style.width, d.getElementById("enginePerfPct").textContent]; };
  same("the battery shows the share of won picks", go(15, 5), ["", "75%", "75%"]); same("and nothing under ten results", go(4, 5), ["none", "0%", "—"]); }
/* earlier meetings */
{ const d = boxes({ hqH2H: "old", lqH2H: "old", aQ1H2H: "old" }), W = {}, per = (...p) => ({ p, ot: NaN, shootout: NaN, regulation: p.reduce((x, y) => x + y, 0), periodsComplete: true });
  const ev = (id, h, a) => ({ id, status: { type: "finished" }, startTimestamp: id, homeTeam: { id: "1" }, awayTeam: { id: "2" }, homeScore: h, awayScore: a });
  const S = { selectedTeamIds: { A: "1", B: "2" }, window: W, document: d, IH_H2H_Q_IDS: ["aQ1H2H", "bQ1H2H", "hqH2H", "lqH2H"], hockeyIsEvent: () => true, hockeyFinalGoals: (x) => x.regulation, hockeyPeriodGoals: (x) => x, IH_710: { h2hWindow: 10 }, engineDebug() {} }, f = use(["extractH2HFromEvents"], S).extractH2HFromEvents;
  W.__lastEventsA = [ev(2, per(1, 0, 2), per(0, 1, 3)), ev(1, per(0, 0, 1), per(2, 0, 0))]; f(); same("the highest and lowest period come from the three periods", [d.getElementById("hqH2H").value, d.getElementById("lqH2H").value], ["5,2", "1,0"]);
  const no = (r) => ({ ...per(r), periodsComplete: false, regulation: r }); W.__lastEventsA = [ev(2, no(3), no(2)), ev(1, no(1), no(0))]; f(); same("without periods the boxes are emptied", [d.getElementById("hqH2H").value, d.getElementById("lqH2H").value, d.getElementById("aQ1H2H").value], ["", "", ""]); }
/* a game without a score has no winner */
{ const c = use(["hockeyEventToCompetition"], { hockeyPeriodGoals: () => ({ p: [], ot: NaN }), hockeyFinalGoals: (x) => (x && x.v !== undefined ? x.v : NaN) }).hockeyEventToCompetition, w = (h, a) => c({ status: { type: "finished" }, homeScore: h, awayScore: a, homeTeam: {}, awayTeam: {} }).competitors.map((x) => x.winner);
  same("a finished game with an empty score has no winner", [w({}, {}), w({ v: 0 }, {}), w({ v: 3 }, { v: 2 })], [[undefined, undefined].map(() => null), [null, null], [true, false]].map((x) => x)); }
{ const t = text("updateTeamUIFromStats"); ok("rest days and dated games of an earlier team do not stay", /restDays = null; AppState\.context\.data\[side\]\.overall\.ftScoredDates10 = \[\]/.test(t)); }
ok("a start does not wait for ever for the move of the names", /Promise\.race\(\[Promise\.resolve\(window\.__ihNamespaceMigration\), new Promise/.test(text("initIHDatabase")));
{ const f = use(["ihNewerTrackerCopy"]).ihNewerTrackerCopy, a = { updatedAt: "2026-12-01T10:00:00Z", from: "big" }, b = (t) => JSON.stringify({ updatedAt: t, from: "small" });
  same("the same time: the small copy counts", [f(a, b("2026-12-01T10:00:00Z")).from, f(a, b("2026-12-01T09:00:00Z")).from, f(a, b("2026-12-01T11:00:00Z")).from, f({ from: "big" }, JSON.stringify({ from: "small" })).from], ["small", "big", "small", "big"]); }
{ const t = text("renderHealthDashboardPanel"); ok("the health words say what the numbers are", /Last \$\{snap\.modelHealth\.recentWindow\} Games Win Rate/.test(t) && !/toFixed\(1\)\} goals/.test(t) && /23\+ settled games/.test(t)); }
ok("the words of a saved pick go into the page as plain text", has("${safeText(p.confidenceGrade)}</span>") && has("safeText(String(p.sampleTier).toUpperCase())"));
ok("a blocked copy is written down once", (html.match(/Clipboard blocked/g) || []).length === 1);
{ const f = use(["describeLast10Field"]).describeLast10Field; same("every box has a name", ["aFTScored", "aQ1Scored", "bQ3AllowedAway", "aQ4Scored", "x"].map(f), ["Team A FT Scored", "Team A P1 Scored", "Team B Away P3 Allowed", "Team A OT Scored", "x"]); }
{ const d = boxes(), f = use(["setTeamInputIntegrityTag"], { document: d }).setTeamInputIntegrityTag, s = d.getElementById("aIntegrityTag").style; f("A", null); f("A", { inputIntegrity: { ok: true, completeOverall: 10 } }); ok("the word beside a team comes back after it was hidden", s.display === "inline"); f("A", null); f("A", { inputIntegrity: { completeOverall: 6 } }); ok("also when it is not complete", s.display === "inline"); }
{ const start = {}; for (const p of ["a", "b"]) for (const q of [1, 2, 3, 4]) for (const m of ["Scored", "Allowed"]) for (const v of ["", "Home", "Away"]) start[p + "Q" + q + m + v] = "old"; const d = boxes(start);
  use(["clearSideFields"], { document: d, window: {}, ihVenueSkipNotice() {}, AppState: { injuries: {} }, defaultInjuryMeta: () => ({}), hideInjuryBox() {}, applyLast10SeriesAlert() {} }).clearSideFields("A");
  Object.keys(start).forEach((id) => d.getElementById(id)); ok("a cleared team leaves no period numbers", Object.keys(start).every((id) => (d.getElementById(id).value === "") === (id[0] === "a"))); }
/* a pick that moved to a better line */
{ const S = { window: {}, ensureTrackedPickKeys: (p) => ({ ...p, signature: "new" }), Date }, names = ["ihStrictFinite", "ihOffMidLine", "ihHalfLine", "isTrackedPickSettled", "safeParseDate", "ihScheduledFixtureStartMs", "ihMidLineCopy"], f = use(names, S).ihMidLineCopy, base = { side: "OVER", line: 4.5, midLine: 6, eventDate: "2099-01-01T00:00:00Z", signature: "old", openLine: 4.5, nowOff: true, nowLine: 7.5, movedAt: 1, reach: [1, 2] };
  const p = f({ ...base, midWinProbability: 0.6, projection: 6.4 }, 0); same("the better line is the pick's own first line", [p.line, p.openLine, p.nowOff, p.nowLine, p.movedAt, p.reach, p.confidence, +p.edge.toFixed(2)], [5.5, undefined, undefined, undefined, undefined, undefined, "B", 0.9].map((x) => (x === undefined ? null : x)));
  const q = f({ ...base, midEdge: 0.4 }, 0); same("an unknown chance has no grade, and the edge counts the half goal", [q.winProbability, q.confidence, +q.edge.toFixed(2)], [null, "", 0.9]); }
{ const f = use(["ihStrictFinite", "trackedLineSegment", "ihSameBetSlot", "isTrackedPickSettled", "ihSameBetDedupe"]).ihSameBetDedupe, b = (o) => ({ eventId: "e", marketKey: "ft", side: "OVER", line: 5.5, ...o });
  same("of two copies the one with the result is shown", f([b({ n: 1, createdAt: "2026-01-01T00:00:00Z" }), b({ n: 2, createdAt: "2026-01-02T00:00:00Z", resultStatus: "win" })]).map((p) => p.n), [2]); same("a copy without a date comes last", f([b({ n: 1 }), b({ n: 2, createdAt: "2026-01-02T00:00:00Z" })]).map((p) => p.n), [2]); }
/* the live games: a check that was put aside writes nothing */
{ const gates = [], shown = []; const code = "let _liveClockPollInFlight=false,_liveClockPollAbort=null,_liveClockPollPromise=null;const g_liveGameStatus=new Map();const window={isIceHockeyLeague:()=>true};const IH_RD_FETCH_POOL=2;function ihRdLimiter(){return (f)=>f();} function pendingTrackedEventIdsByLeague(){return new Map([['l',new Set(['1'])]]);} function ihLiveFetchHockeyEvents(){return new Promise((r)=>gates.push(r));} function isCompetitionLive(){return {live:true};} function ihLiveRemember(){} function settlePendingPicksFromCompetition(){shown.push('settle');} function renderTrackedPicks(){shown.push([...g_liveGameStatus.values()].map((x)=>x.clock).join());} function scheduleLiveClockPoll(){shown.push('plan');} function engineDebug(){}\n" + ["pollLiveGameClocks", "freshLiveGameClocks", "_pollLiveGameClocksImpl"].map((n) => text(n)).join("\n") + "\nreturn { a: pollLiveGameClocks, b: freshLiveGameClocks, busy: () => _liveClockPollInFlight };";
  const o = new Function("gates", "shown", code)(gates, shown), ev = (clock) => [{ id: "1", competitions: [{ status: { displayClock: clock, period: 1, type: { state: "in" } }, competitors: [] }] }];
  const one = o.a(); await wait(1); const two = o.b(); await wait(1); gates[0](ev("old")); await one; ok("the old check writes nothing and does not free the new one", !shown.length && o.busy() === true); gates[1](ev("new")); await two; ok("the new one is shown", shown.includes("new") && shown.filter((x) => x === "plan").length === 1 && !o.busy()); }
/* sending the picks */
{ const sent = []; let snapThere = false; const picks = [{ pickId: "p1", snapshot: { big: 1 }, x: 1 }]; let queue = [];
  const go = async (state, exit) => { const key = (p) => p.pickId, S = { cache: { chunks: {} }, state, exit };
    const f = new Function("S", "sent", "Q", "srv", "let g_ihTk3Mode='v3',g_ihTk3Cache=S.cache,g_ihTk3Manifest={v:3,rev:1,chunks:{}},g_ihTk3ServerTomb=new Set(),g_trackerSaveFailureCount=0,g_ihSyncRetryNeeded=false;const g_ihTk3Stats={},IH_TK3_DELTA_BYTES=60*1024,IH_TK3_DELTA_MAX_PICKS=80,IH_TK3_DELTA_MAX_DAYS=6,IH_TK3_DELTA_CHUNK_BYTES=1e7,IH_TK3_BASE='',IH_PERMA_DELETED_PICK_IDS=new Set();const ihTk3Key=(p)=>p.pickId,ihTk3Day=()=>'2026-12-26',ihIsPermaDeletedPick=()=>false,ihTk3IsTomb=()=>false,isPickDeleted=()=>false,ihTk3LeanForUpload=(p)=>{const o={...p};delete o.snapshot;return o;},ihTk3PickHash=(p)=>JSON.stringify(ihTk3LeanForUploadX(p)),ihTk3ServerIndex=()=>srv,ihTk3ReadDeleteQueue=()=>Q.list,ihTk3WriteDeleteQueue=(q)=>{Q.list=q;},getTrackerHeaders=()=>({}),ihPersistMark=()=>{},ihSetTrackerSyncError=()=>{},ihScheduleSyncRetry=()=>{},ihTk3ApplyAccepted=()=>{},ihTk3CacheWrite=async()=>{},ihTk3FetchChunks=async()=>({}),fetchTrackerJson=async(u,o)=>{sent.push(JSON.parse(o.body));sent.sizes=(sent.sizes||[]).concat(new TextEncoder().encode(o.body).length);return {res:{ok:true,status:200},data:{ok:true,kept:[],chunks:{},manifest:null}};};function ihTk3LeanForUploadX(p){const o={...p};delete o.snapshot;return o;} const setTimeout=(f)=>{f();return 1;};\n" + text("ihTk3PushDelta") + "\nreturn ihTk3PushDelta;")(S, sent, go.Q, go.srv); return f(state, exit); };
  go.Q = { list: [] }; const lean = { pickId: "p1", x: 1 };
  go.srv = new Map([["p1", { hash: JSON.stringify(lean), hasSnap: false }]]); await go({ activePicks: picks }, false); ok("the details of a pick are sent later when they were left out before", sent.length === 1 && !!sent[0].picks[0].snapshot);
  sent.length = 0; go.srv = new Map([["p1", { hash: JSON.stringify(lean), hasSnap: true }]]); await go({ activePicks: picks }, false); ok("and only once", sent.length === 0);
  sent.length = 0; go.srv = new Map([["p1", { hash: JSON.stringify(lean), hasSnap: false }]]); await go({ activePicks: [{ pickId: "p1", x: 1, snapshot: { t: "x".repeat(70000) } }] }, false); ok("details that never fit are not tried again and again", sent.length === 0);
  sent.length = 0; sent.sizes = []; go.srv = new Map(); go.Q = { list: Array.from({ length: 500 }, (_, i) => ({ key: "k".repeat(180) + i, day: "2026-12-26" })) }; await go({ activePicks: [{ pickId: "p2", n: "é".repeat(20000) }] }, false);
  ok("many deleted picks go in parcels that fit, and all go", sent.sizes.every((n) => n <= 60 * 1024) && sent.reduce((s, b) => s + (b.deletes || []).length, 0) === 500 && go.Q.list.length === 0); }
{ const f = use(["marketLabel"].slice(0, 0)); void f; const m = new Function(text("marketLabel", 1) + "\nreturn marketLabel;")(); same("the first half is named for both teams", ["h1_team_a", "h1_team_b", "team_a"].map((k) => m({ marketKey: k }, { home: "H", away: "A" })), ["1H H Total", "1H A Total", "H Total"]); }
ok("periods typed by hand are marked as the owner's own", /last10SeriesFieldIds\(\)\.filter\(\(id\) => \/\^\[ab\]Q\[1-4\]\//.test(html) && has("...IH_H2H_Q_IDS.map((id) => [id, \"ft\"])"));
ok("a fault of today does not stop tomorrow's list", has("_dayErr[dayKeyOf(off)]") && !/_dayErr = ""/.test(html));
ok("the warning over the boxes is right for both kinds", has('"⚠ LAST-10 INPUT — "') && !has("field(s) exceed "));
ok("after a save the cleaned list is kept", /AppState\.tracker\.state = normalizeTrackerState\(merged\);/.test(text("_flushTrackerSaveUnsafe")));
{ const go = async (chunks) => { try { return await new Function("chunks", "const IH_TK3_BUNDLE_BYTES=1,IH_TK3_BASE='',g_ihTk3Stats={};function ihTk3Budget(i){return [i];} function getTrackerHeaders(){} async function fetchTrackerJson(){return {res:{ok:true},data:{chunks}};}\n" + text("ihTk3FetchChunks") + "\nreturn ihTk3FetchChunks;")(chunks)(["a:1"], { chunks: {} }); } catch (e) { return String(e.message); } };
  ok("a part the server forgot is not saved as empty", /missing from response/.test(await go({}))); same("an empty part is fine", await go({ "a:1": [] }), { "a:1": [] }); }
{ const at = html.indexOf("if (!st.file", html.indexOf("function find(m) {", html.indexOf("not a ratings file"))), t = "function find(m) {" + html.slice(at, html.indexOf("\n", at)); const go = (day) => { const st = { file: { at: day }, byId: { get: () => { throw new Error("read"); } } }; try { return new Function("st", "OLD_MS", t + "\nreturn 0;}\nreturn find;")(st, 4 * 864e5)({}); } catch (_e) { return "read"; } };
  same("a ratings file counts only with a day that can be read", [go(undefined), go("x"), go(Date.now() - 5 * 864e5), go(Date.now() + 9e6), go(Date.now() - 1000)], [null, null, null, null, "read"]); }
{ const f = use(["ihALSafeClone", "ihALConfigInventory"], { window: { iceHockeyModel: { config: { B: 2, A: { x: 1 } } } } }).ihALConfigInventory; same("the learner page lists the settings", f().map((r) => [r.key, r.value]), [["A", { x: 1 }], ["B", 2]]);
  const era = (eras, cur) => { const ihBr = { eras }; const r = new Function("ihBr", "cur", "const ihBrEngineFp=()=>cur,ihBrLog=()=>{};\n" + text("ihBrCheckEra") + "\nreturn ihBrCheckEra();")(ihBr, cur); return [r, ihBr.eras.length, ihBr.eras[ihBr.eras.length - 1].fp]; };
  same("the first look with settings is no new version; a changed setting is", [era([{ fp: "a", gen: "g", tun: {} }], { fp: "b", gen: "g", tun: { A: "1" } }), era([{ fp: "b", gen: "g", tun: { A: "1" } }], { fp: "c", gen: "g", tun: { A: "2" } })], [[false, 1, "b"], [true, 2, "c"]]); }
console.log(good + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
