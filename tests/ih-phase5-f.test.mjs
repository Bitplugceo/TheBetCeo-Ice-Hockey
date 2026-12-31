/* Phase 5 batch F (ice hockey): audit Issues 244-296 that are present here.
   Made-up data only, no live services. Run: node tests/ih-phase5-f.test.mjs */
import fs from "node:fs";
import vm from "node:vm";
import { readSplit } from "../tools/split-text.mjs";
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("index.html"), worker = read("new-worker.js");
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const between = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error("not found: " + a); return t.slice(i, j); };
const run = (code, ctx = {}) => { const c = vm.createContext(Object.assign({ console }, ctx)); vm.runInContext(code, c); return c; };

/* 247: the impact card reads the saved reasons */
{
  const c = run(between(html, "function labelFromKeyMap", "function getTrackedPickEdgeBucketLabel")
    + between(html, "function getTrackerImpactKeyFromPickLike", "function getLatestSeenLineForTrackedPick"));
  const k = (reasons, extra = {}) => c.getTrackerImpactKeyFromPickLike({ trackerSoftInfluence: { action: "soft_grade_only", reasons }, ...extra });
  ok("247 strong / weak / would-block / none / lock each have their own group",
    c.getTrackerImpactLabel(k(["tracker strong market"])) === "Strong market" &&
    c.getTrackerImpactLabel(k(["tracker weak market"])) === "Weak market" &&
    c.getTrackerImpactLabel(k(["tracker weak market", "tracker no-play block"])) === "Would have been blocked" &&
    c.getTrackerImpactLabel(k([])) === "No tracker note" &&
    c.getTrackerImpactLabel(k([], { lockRestricted: true })) === "Lock restricted");
}

/* 249: hidden injury boxes are gone, the hide function stays empty for its callers */
ok("249 no injury box markup, style or colour", !/class="injury-box"|id="injuryBox|\.injury-box|inj-title|--injury-title/.test(html));
ok("249 hideInjuryBox is an empty function", html.includes("function hideInjuryBox() {}"));

/* 254: the loss hot spot speaks of the loss rate */
ok("254 loss rate wording", html.includes('"Loss rate is statistically above the overall " + Math.round(overallLossRate * 100)') && !html.includes("Win rate is statistically below"));

/* 255: gameScore is kept when Team A is away and found by name */
ok("255 gameScore uses ihTeamAIsAway", !html.includes("const _awayIsA") && /if \(isTeamAHome \|\| ihTeamAIsAway\) \{/.test(html));

/* 259: no unreachable openLeagues branch in the Predict click */
{
  const s = between(html, '$("apStart").addEventListener("click"', '$("apPause")');
  ok("259 Predict click has no dead league branch", !s.includes("openLeagues"), s);
  ok("259 Predict still disabled without leagues", html.includes('$("apStart").disabled = running || !S.cfg.leagues.length;'));
}

/* 261: a refusal from the server is not a legacy server */
{
  let answer = null;
  const ctx = {
    IH_TK3_BASE: "/v3", getTrackerHeaders: () => ({}), ihPersistMark: () => {},
    g_ihTk3Stats: { manifestFetches: 0 }, g_ihTk3Mode: null, g_ihTk3Manifest: null, g_ihTk3ServerTomb: null,
    fetchTrackerJson: async () => answer
  };
  const c = run(between(html, "async function ihTk3GetManifest()", "async function ihTk3DetectMode"), ctx);
  answer = { res: { ok: false, status: 503 }, data: { ok: false } };
  let threw = "";
  try { await c.ihTk3GetManifest(); } catch (e) { threw = e.message; }
  ok("261 a 503 throws a fetch error and sets no legacy mode", /fetch of the server's list of picks failed: HTTP 503/.test(threw) && !c.g_ihTk3Mode, [threw, c.g_ihTk3Mode]);
  answer = { res: { ok: true, status: 200 }, data: { v: 3, notMigrated: true } };
  ok("261 notMigrated still means legacy", (await c.ihTk3GetManifest()) === null && c.g_ihTk3Mode === "legacy");
  c.g_ihTk3Mode = null;
  answer = { res: { ok: true, status: 200 }, data: { v: 3, chunks: {}, tomb: [] } };
  const v3 = await c.ihTk3GetManifest();
  ok("261 a good manifest means v3", !!v3 && c.g_ihTk3Mode === "v3");
  ok("261 push refuses to go the old way when the mode is unknown",
    between(html, "async function pushTrackerStateToServer", 'if (g_ihTk3Mode === "v3")')
      .includes('if (!g_ihTk3Mode && !isExit) throw new Error("fetch of the server\'s list of picks failed");'));
}

/* 264 + 265: overtime verdicts from regulation periods; the dead basketball recipe and noOt are gone */
{
  ok("265 no dead generic recipe, no noOt either side", !html.includes("noOt") && !worker.includes("noOt") && !html.includes("getLeagueRegulationPeriods(p.league)"));
  const src = between(worker, "function pushCleanWatch(p)", "async function pushSrFinal")
    + between(worker, "function pushVerdict(w, m)", "async function pushWatchTick");
  const c = run((worker.match(/^const PUSH_(?:NEVER|LATER)\b.*$/gm) || []).join("\n") + "\n" + src + "\nthis.clean = pushCleanWatch; this.verdict = pushVerdict;");
  const ot = { status: { name: "After overtime", _id: 110 }, matchstatus: "result", teams: { home: { name: "A" }, away: { name: "B" } },
    result: { home: 4, away: 3 }, periods: { p1: { home: 1, away: 1 }, p2: { home: 1, away: 1 }, p3: { home: 1, away: 1 }, p4: { home: 1, away: 0 } } };
  const watch = (g, side, line) => c.clean({ k: "k", ev: "123456", t: 1, pk: "p", mt: "m", side, line, g });
  ok("264 OT full-game OVER 6.5 loses on regulation 6", c.verdict(watch({ s: "sum", p: ["p1", "p2", "p3"] }, "over", 6.5), ot).st === "loss");
  ok("264 OT full-game UNDER 6.5 wins on regulation 6", c.verdict(watch({ s: "sum", p: ["p1", "p2", "p3"] }, "under", 6.5), ot).st === "win");
  ok("264 OT handicap uses the final with overtime", c.verdict(watch({ s: "hcap", p: "res" }, "home", -0.5), ot).st === "win");
  ok("265 server drops a noOt mark sent by an old page", !("noOt" in watch({ s: "sum", p: "res", noOt: true }, "over", 1).g));
}

/* 266: the unused imports found in this engine are gone */
ok("266 unused imports gone", !read("tests/honest.test.mjs").includes("RULE") && !/import \{ report, table, tell, tally \}/.test(read("tools/own-job.mjs")));

/* 267: no secret needed */
ok("267 evidence card text corrected", html.includes("and every six hours on the server.</div>") && !html.includes("IH_ENGINE_USER secret"));

/* 268: dead gate commands answer bad_op, live ones still answer */
{
  const mod = await import("../new-worker.js");
  const Gate = mod.IceHockeyGate;
  const store = new Map();
  const state = { storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); }, delete: async (k) => { store.delete(k); }, list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() };
  const g = new Gate(state, {}); await g.ready;
  const op = async (body) => { const r = await g.fetch(new Request("https://sb-gate.internal/op", { method: "POST", body: JSON.stringify(body) })); return r.json(); };
  for (const dead of ["reset", "repairtick", "settle", "settletick"]) {
    const r = await op({ op: dead });
    ok("268 dead command " + dead + " answers bad_op", r.error === "bad_op", r);
  }
  for (const live of ["repair", "repaircfg", "settlecfg", "state", "diag"]) {
    const r = await op({ op: live });
    ok("268 live command " + live + " still answers", r.ok === true, r);
  }
}

/* 273: the settings row is named for the way it counts */
{
  const { WAYS } = await import("../tools/settings-core.mjs");
  ok("273 row 7 named for league's own weights", WAYS[7] === "same, league's own weights"
    && readSplit("tools/settings-core.mjs").includes('["ratings + settings, league\'s own weights", 7]'));
}

/* 275: dead merge steps gone, key is the signature */
{
  ok("275 dead merge steps removed", !worker.includes("const activeKeys") && worker.includes("return makeTrackedSignature(safe);"));
  const src = between(worker, "function makeTrackerActiveMergeKey", "\nfunction mergeTrackerActivePicks");
  const c = run(src, { ensureTrackedPickKeys: (p) => p, makeTrackedSignature: (p) => "sig:" + (p.eventId || "") });
  ok("275 merge key is the tracked signature", c.makeTrackerActiveMergeKey({ eventId: "7" }) === "sig:7");
}

/* 278: both slow last steps are named late (timers scaled x1/100) */
{
  const ctx = {
    window: {}, document: { getElementById: () => null }, navigator: { onLine: true }, console,
    setTimeout: (f, ms) => setTimeout(f, Math.max(1, ms / 100)), clearTimeout,
  };
  ctx.window.fetch = async () => ({ status: 200 });
  vm.createContext(ctx);
  vm.runInContext(read("shared/raid.js"), ctx);
  const slow = (ms) => () => new Promise((r) => setTimeout(r, ms));
  const rep = await ctx.window.engineRaid.run({
    log: () => {}, open: () => [], first: [], jobs: [["job", async () => {}]],
    last: [["one", slow(46)], ["two", slow(95)]], after: [],
  });
  ok("278 both slow last steps named late", rep && rep.late.includes("one") && rep.late.includes("two"), rep && rep.late);
  ok("278 page copy synced", html.includes("{ let open = true, one = cfg.last[i];"));
}

/* 279: a hung ratings request times out and the next pull tries again */
{
  const src = between(html.slice(html.indexOf('id="ih-ratings-v1"')), "function pull(force) {", "function find(m) {");
  let fetches = 0, timer = null;
  const ctx = {
    IH_WORKER_BASE_URL: "https://example.invalid", AbortController, DecompressionStream, Response, console,
    setTimeout: (f, ms) => { timer = { f, ms }; return 1; }, clearTimeout: () => { timer = null; },
    fetch: (url, opts) => { fetches++; return new Promise((_res, rej) => { opts.signal.addEventListener("abort", () => rej(new Error("aborted"))); }); },
  };
  vm.createContext(ctx);
  vm.runInContext("var busy = null, st = { file: null, at: 0, triedAt: 0, error: null }, EVERY_MS = 3 * 36e5, AGAIN_MS = 60e3;\n"
    + src + "\nthis.pull = pull; this.state = () => ({ busy: !!busy, error: st.error });", ctx);
  const first = ctx.pull(true);
  ok("279 request carries a 15 s limit", fetches === 1 && timer && timer.ms === 15000, timer && timer.ms);
  timer.f();
  await first;
  ok("279 hung request ends and frees busy", ctx.state().busy === false && /aborted/.test(ctx.state().error || ""), ctx.state());
  const second = ctx.pull(true);
  ok("279 next pull fetches again", fetches === 2, fetches);
  timer.f(); await second;
}

/* 283: the lab only uses games over when the prediction was saved */
ok("283 lab ctx time capped at cap-3.5h", html.includes("t: Math.min(r.t, r.cap - 3.5 * MS_H),")
  && html.includes("fixtureUt(idA, idB, Math.min(r.t, r.cap - 3.5 * MS_H) - 1, r.competitionId)"));
ok("283 lab rows carry the capture time", /cap: b\.capturedAtMs/.test(html));

/* 284: markets of one game count as one game in the CI */
{
  const code = between(html, "/* the markets of one game win and lose together", "const ab = {");
  const rows = Array.from({ length: 6 }, (_, i) => ({ competitionId: "9", b: { eventKey: "g" + Math.floor(i / 3) } }));
  const hold = { diffs: [1, 1, 1, -1, -1, -1] }, cut = 0;
  const bootCI = (vals) => vals, S = { lab: {} }, ihOmegaLookAlpha = () => 0.05;
  const ci = eval(code + "\nci;");
  ok("284 diffs summed per game before CI", JSON.stringify(ci) === "[3,-3]", ci);
}

/* 285 + 287: true text, named market */
ok("285 lab text says not used", html.includes('"); not used, tested again with new results."') && !html.includes("running in shadow and recording live"));
ok("287 Edge Lab names winner_total and w_ou", /winner_total: "Winner & Total", w_ou: "Winner & Total"/.test(html));

/* 291: server repair compares omegaCtx.series, full-game markets only */
{
  const markets = eval(between(worker, "var SB_REPAIR_MARKETS", "\n").replace("var SB_REPAIR_MARKETS =", ""));
  ok("291 no first-half markets repaired", JSON.stringify(markets) === '["ft","team_a","team_b","winner","handicap"]', markets);
  const sbRepDelta = eval(between(worker, "function sbRepDelta", "\nfunction sbRepRepairBatch") + "\nsbRepDelta;");
  ok("291 delta of identical series is 0", sbRepDelta([3, 2, 4, 1, 5], [3, 2, 4, 1, 5]) === 0);
  ok("291 delta of +4 series is 4", sbRepDelta([7, 6, 8, 5, 9], [3, 2, 4, 1, 5]) === 4);
  ok("291 fewer than 3 stored scores: no comparison", sbRepDelta([3, 2], [3, 2, 4]) === null && sbRepDelta(null, [3, 2, 4]) === null);
  ok("291 batch reads omegaCtx.series", worker.includes("batch.omegaCtx.series[mk]") && worker.includes('path: "omegaCtx.series." + mk') && !worker.includes("sbRepHarvest"));
}

/* 292: manifest list fixed even when a chunk needs no writing */
ok("292 non-dirty chunk reconciles manifest", worker.includes("an earlier try wrote this part but not the list") && worker.includes("listed.b !== text.length") && worker.includes("metaChanged = true;"));

/* 293: stale empty scope list cannot leak picks after records load */
ok("293 scope refresh guard present", html.includes("var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;") && html.includes("had * 10 >= has * 9"));
{
  const asyncOk = (had, has) => had * 10 >= has * 9;
  ok("293 empty -> 4040 records recomputes at once; one new result stays async", !asyncOk(0, 4040) && asyncOk(4040, 4041) && asyncOk(100, 111) && !asyncOk(100, 112));
}

/* 296: old lineMemory store removed both sides (g_engineLineMemory stays) */
ok("296 page carries no lineMemory field", !/lineMemory\s*:/.test(html) && !html.includes("/linememory") && !html.includes("lmRev") && !html.includes("cache.lm"));
ok("296 worker carries no lineMemory field", !worker.includes("lineMemory") && !worker.includes("lmRev"));
ok("296 real line memory untouched", html.includes("g_engineLineMemory"));

console.log((fail ? "FAIL" : "PASS") + " ih-phase5-f: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
