/* Ice hockey whole-slate run (tennis tools/shadow-run.js parity): opens the real page headless and, for every match
   starting within the next SHADOW_HORIZON_H hours (48 by default), does exactly what you do:
   pick the match -> Sportradar stats + current lines -> Run. Any pick the page makes is tracked as an AUTO pick
   (auto: true, its own "auto|" signature, so it never overwrites a pick you made) and synced to the worker, which
   settles it. Nothing is invented: a match with too little history or no lines gets no pick, by the page's own rules.

   Saved stats (fast predict): after each run the match's fetched stats are captured, the page is wiped, the
   capture is replayed and Run again; the capture is saved to the worker (/ih/fast) only when both runs give exactly
   the same output rows. A match whose stats were saved less than SHADOW_RESAVE_MIN minutes ago is skipped.

     node tools/shadow-run.js                 run against the live worker
     SHADOW_MAX=5 node tools/shadow-run.js    limit the number of matches
     SHADOW_DRY=1 node tools/shadow-run.js    run, but write nothing to the worker (tracker and saved stats)
   Env: IH_ENGINE_PIN (the page PIN; needed to save stats when the worker has a PIN). Used by
   .github/workflows/shadow-run.yml. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), MAX = Number(process.env.SHADOW_MAX) || 120, DRY = !!process.env.SHADOW_DRY;
const HORIZON_H = Number(process.env.SHADOW_HORIZON_H) || 48, RESAVE_MS = (Number(process.env.SHADOW_RESAVE_MIN) || 200) * 60e3;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
      const file = path.join(ROOT, rel); if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(res);
    }).listen(0, "127.0.0.1", () => resolve(srv));
  });
}

(async () => {
  const srv = await serve(); const port = srv.address().port;
  const browser = await chromium.launch(); const page = await browser.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e && e.message || e).slice(0, 300)));
  /* every request this run makes to the worker, by route: its cost against Cloudflare's 100k/day */
  const wk = { n: 0, by: {} }, count = (u) => { wk.n++; const k = new URL(u).pathname + (/[?&]url=/.test(u) ? " (Sportradar proxy)" : ""); wk.by[k] = (wk.by[k] || 0) + 1; };
  page.on("request", (q) => { const u = q.url(); if (/workers\.dev/.test(u)) count(u); });
  const workerBase = await (async () => { const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"); const m = /var IH_WORKER_BASE_URL = "([^"]+)"/.exec(html); return m ? m[1].replace(/\/+$/, "") : null; })();
  if (!workerBase) throw new Error("IH_WORKER_BASE_URL not found in index.html");
  /* ENGINE-LOCK-V3: the worker refuses every request without the PIN token. Unlock once (IH_ENGINE_PIN, or a token in
     ENGINE_LOCK_TOKEN), give the page the token before it loads, and add it as lk= to this script's own worker requests. */
  let lockTok = String(process.env.ENGINE_LOCK_TOKEN || "").trim(), lockExp = Date.now() + 11 * 3600e3;
  if (!lockTok && process.env.IH_ENGINE_PIN) {
    try { const u = await fetch(workerBase + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: String(process.env.IH_ENGINE_PIN).trim() }) }); count(workerBase + "/lock/v1/unlock"); const j = await u.json(); if (j && j.token) { lockTok = String(j.token); lockExp = Number(j.exp) || lockExp; } else console.log("unlock refused: " + JSON.stringify(j).slice(0, 120)); } catch (e) { console.log("unlock failed: " + String(e && e.message || e)); }
  }
  if (lockTok) {
    await page.addInitScript((t) => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify(t)); } catch (_e) {} }, { token: lockTok, exp: lockExp });
    const nodeFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => { let u = String(input && input.url ? input.url : input); if (u.indexOf(workerBase + "/") === 0 && u.indexOf("/lock/v1/") < 0) u += (u.includes("?") ? "&" : "?") + "lk=" + encodeURIComponent(lockTok); return nodeFetch(u, init); };
  }
  /* IH-LEARN-BASE-V1: the learner's base (records within 120 days, learnt settings, learner states) saved by the last
     run. Without it this browser would learn from the last 4 days only and predict with the starting settings. */
  const USER = (() => { const m = /const TRACKER_FIXED_USER_KEY = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "index.html"), "utf8")); return m ? m[1] : ""; })();
  const baseUrl = workerBase + "/evidence/v1/base?user=" + encodeURIComponent(USER);
  let base = null; const learnBase = { found: false };
  try {
    const r = await fetch(baseUrl, { headers: { "X-Engine-User": USER } }); count(baseUrl);
    if (r.status === 200) { const j = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString("utf8")); if (j && j.kind === "ih-learner-base" && Array.isArray(j.rows)) { base = j; learnBase.found = true; learnBase.records = j.rows.length; learnBase.savedAt = new Date(Number(j.at) || 0).toISOString(); } }
    else learnBase.status = r.status;
  } catch (e) { learnBase.error = String(e && e.message || e).slice(0, 160); }
  if (base && base.ls && typeof base.ls === "object") {
    const lsRe = /^(IH_OMEGA_STATE_V1|IH_GOD_AUTONOMY_V1|IH_BRAIN_V2|IH_VERIFIED_TUNINGS|IH_OOS_VALIDATION_RESULTS|IH_CALIBRATION_METRICS|IH_EDGELAB_RELEASE_ALL_V1|IH_EDGELAB_RELEASE_SCOPES_V1|IH_EL_SETTINGS_V1|IH_EL_ALERTED)$/;
    const ls = {}; Object.keys(base.ls).forEach((k) => { if (lsRe.test(k) && typeof base.ls[k] === "string") ls[k] = base.ls[k]; });
    await page.addInitScript((m) => { try { Object.keys(m).forEach((k) => localStorage.setItem(k, m[k])); } catch (_e) {} }, ls);
  }
  /* Sportradar: from Node (a browser page on 127.0.0.1 is refused). GFX-42: when Sportradar refuses this machine
     (403 / Access Denied), that refusal is respected: no detour through the worker's proxy; the run stops early. */
  const sr = { direct: 0, proxy: 0, failed: 0, refused: false };
  await page.route(/^https:\/\/stats\.fn\.sportradar\.com\//, async (r) => {
    const u = r.request().url();
    const get = async (url) => { const res = await fetch(url, { headers: { Accept: "application/json" } }); return { status: res.status, type: res.headers.get("content-type") || "application/json", body: Buffer.from(await res.arrayBuffer()) }; };
    try {
      if (sr.refused) { sr.failed++; return r.abort(); }
      const out = await get(u);
      if (out.status === 403 || /Access Denied/i.test(out.body.slice(0, 400).toString())) { sr.refused = true; sr.failed++; return r.abort(); }
      if (out.status === 200 && /"doc"/.test(out.body.slice(0, 300).toString())) sr.direct++; else sr.failed++;
      await r.fulfill({ status: out.status, body: out.body, headers: { "content-type": out.type, "access-control-allow-origin": "*" } });
    } catch (e) { sr.failed++; await r.abort(); }
  });
  await page.route(/sportybet\.com/, (r) => r.abort()); /* SportyBet only ever through the worker's shared queue */
  const blocked = {};
  if (DRY) await page.route(/workers\.dev\//, (r) => { const m = r.request().method(); if (m === "GET" || m === "OPTIONS") return r.continue(); const k = m + " " + new URL(r.request().url()).pathname; blocked[k] = (blocked[k] || 0) + 1;
    if (/\/delta/.test(k)) { try { const j = JSON.parse(r.request().postData() || "{}"); blocked.deltaContent = { picks: (j.picks || []).map((p) => (p.auto ? "AUTO " : "OWN ") + (p.signature || "").slice(0, 60)), deletes: (j.deletes || []).length, lineMemory: !!j.lineMemory }; } catch (_e) {} }
    return r.abort(); }); /* dry: the page writes nothing either */
  await page.addInitScript(() => { window.IH_SHADOW = true; /* picks made here are AUTO picks */ });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(8000);
  /* APP-SETTINGS-V1: predict in the mode the app saved on the worker (normal / hard / strong; Hard when none is saved) */
  { const ms = await page.evaluate(() => (window.appSettings ? window.appSettings.loadForShadow() : { ok: false, mode: "hard", error: "no appSettings" })).catch((e) => ({ ok: false, mode: "hard", error: String(e && e.message || e) }));
    console.log("Prediction mode saved by the app: " + ms.mode + (ms.ok ? "" : " (default; " + ms.error + ")")); }
  await page.evaluate(() => { const o = document.getElementById("engineLockOverlay"); if (o) o.remove(); });
  let saved = {}; try { const j = await (await fetch(workerBase + "/ih/fast")).json(); count(workerBase + "/ih/fast"); saved = (j && j.rows) || {}; } catch (_e) {}
  /* IH-LEARN-SYNC-V1 + IH-LEARN-BASE-V1: the learner base from the last run plus every record written since, so this run can settle the finished ones
     (results from Sportradar, as the app does) and upload them again with their results */
  let learner = { skipped: DRY ? "dry run" : null, base: learnBase };
  if (base) {
    try {
      learnBase.restore = await page.evaluate(async (b) => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        for (let i = 0; i < 40 && !window.ihLearnerBase; i++) await sleep(250);
        return window.ihLearnerBase ? await window.ihLearnerBase.restore(b) : { error: "no learner base support" };
      }, { meta: base.meta || null, seen: base.seen || {}, skip: base.skip || {} });
      const st = { added: 0, merged: 0, bad: 0 };
      for (let i = 0; i < base.rows.length; i += 300) {
        const r = await page.evaluate((rows) => window.ihLearnerBase.addBatches(rows), base.rows.slice(i, i + 300));
        st.added += r.added || 0; st.merged += r.merged || 0; st.bad += r.bad || 0;
      }
      learnBase.loaded = Object.assign(st, await page.evaluate(() => window.ihLearnerBase.finishLoad()));
    } catch (e) { learnBase.error = String(e && e.message || e).slice(0, 160); }
    base = null; /* free the memory */
  }
  /* every record written since the base was saved (new runs, and ones settled elsewhere) */
  if (!DRY) learner.pull = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 30 && !(window.ihRemoteLearner && window.ihRemoteLearner.on()); i++) await sleep(500);
    if (!window.ihRemoteLearner || !window.ihRemoteLearner.on()) return { error: "worker learner sync unavailable" };
    return await window.ihRemoteLearner.pull();
  }).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
  /* settle what has finished, then train, so the picks below use what the learner has learnt */
  learner.prep = await page.evaluate(async (dry) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = {};
    try {
      if (!dry && window.ihOmega && typeof window.ihOmega.catchUpSettle === "function") {
        for (let i = 0; i < 40; i++) { const r = await window.ihOmega.catchUpSettle(true); if (!(r && r.skipped && /already running/.test(String(r.reason)))) { out.settle = r || { ok: true }; break; } await sleep(3000); }
      }
      out.train = window.ihLearnerBase ? await window.ihLearnerBase.train() : null;
      const t0 = Date.now();
      if (window.ihOmega && window.ihOmega._internals && window.ihOmega._internals.runNow) {
        for (let i = 0; i < 20; i++) {
          const before = (window.ihOmega.state().lab || {}).lastRunAt || 0;
          await Promise.race([window.ihOmega._internals.runNow(), sleep(600000)]);
          if (((window.ihOmega.state().lab || {}).lastRunAt || 0) !== before) break;
          await sleep(5000);
        }
        const S = window.ihOmega.state();
        out.omega = { ms: Date.now() - t0, lastRunAt: S.lab && S.lab.lastRunAt ? new Date(S.lab.lastRunAt).toISOString() : null, level: S.level, settledTotal: S.settle && S.settle.settled || 0 };
      }
    } catch (e) { out.error = String(e && e.message || e).slice(0, 160); }
    return out;
  }, DRY).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
  console.log("Learner before the slate: " + JSON.stringify(learner));

  const out = [], snaps = [], slates = []; let left = MAX; const doneIds = new Set();
  for (const day of [0, 1, 2]) {
    if (left <= 0 || sr.refused) break;
    const slate = await page.evaluate(async ({ day, horizonH }) => {
      const ls = document.getElementById("leagueSelect"); if (ls) ls.value = "";
      await loadFixtures(day);
      const now = Date.now(), fs = document.getElementById("fixtureSelect");
      const all = Array.from(fs.options).filter((o) => o.value).map((o) => { const n = Number(o.dataset.eventTimestamp); return { id: o.value, league: o.dataset.league || "", home: o.dataset.home || "", away: o.dataset.away || "", start: n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(o.dataset.eventDate || "") }; });
      return { day, listed: all.length, due: all.filter((f) => f.start > now + 30 * 60e3 && f.start < now + horizonH * 3600e3) };
    }, { day, horizonH: HORIZON_H });
    const now = Date.now(), due = slate.due.filter((f) => !doneIds.has(f.id));
    const fresh = due.filter((f) => !(saved[f.id] && now - Number(saved[f.id].at) < RESAVE_MS)).sort((a, b) => a.start - b.start).slice(0, left);
    slates.push({ day, listed: slate.listed, due: due.length, alreadySaved: due.length - due.filter((f) => !(saved[f.id] && now - Number(saved[f.id].at) < RESAVE_MS)).length, ran: fresh.length });
    left -= fresh.length;
    console.log(`${["today", "tomorrow", "the day after"][day]}: matches listed ${slate.listed}; starting within ${HORIZON_H} h ${due.length}; stats saved < ${RESAVE_MS / 60e3} min ago ${slates[slates.length - 1].alreadySaved}; running ${fresh.length}`);
    for (const f of fresh) {
      if (sr.refused) { console.log("Sportradar refused the runner: the remaining matches were not run"); break; }
      doneIds.add(f.id);
      const r = await page.evaluate(async ({ f, day }) => {
        const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
        const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (fn()) return true; } catch (_e) {} await sleep(200); } return false; };
        const fsel = () => document.getElementById("fixtureSelect");
        const pickAndFetch = async () => {
          const before = window.__ihFixtureFetchP; fsel().value = f.id; onFixtureSelect();
          if (!(await waitFor(() => window.__ihFixtureFetchP && window.__ihFixtureFetchP !== before, 15000))) return { error: "fetch did not start" };
          try { return (await window.__ihFixtureFetchP) || {}; } catch (e) { return { error: String(e && e.message || e) }; }
        };
        window.__ihFixtureDay = day;
        const ls = document.getElementById("leagueSelect");
        if (!Array.from(ls.options).some((o) => o.value === f.league)) { try { await window.ihRenderDayLeagues(day); } catch (_e) {} }
        if (ls.value !== f.league || !Array.from(fsel().options).some((o) => o.value === f.id)) { ls.value = f.league; onLeagueChange(); }
        if (!(await waitFor(() => Array.from(fsel().options).some((o) => o.value === f.id) && !window.__ihFixtureLoading, 30000))) return { skipped: "match not in its league's list" };
        const first = await pickAndFetch();
        if (!first || first.ok !== true) return { skipped: "stats: " + String(first && (first.error || first.reason) || "fetch failed").slice(0, 160) };
        const snap = window.ihFastRepredict.capture();
        const run1 = await runEngine(); const sig1 = window.ihFastRepredict.signature(window.__lastRunFinalPicks);
        /* Design: every output row of the first run is saved with the stats, NO PLAY rows included, so a page shows the prediction without running it */
        if (snap) { snap.picks = window.ihFastRepredict.savedPicks(window.__lastRunFinalPicks); snap.mode = ihPredMode(); }
        const plays = (window.__lastRunFinalPicks || []).filter((p) => !!p.confidence && p.trackable !== false && p.marketKey !== "winner_total").map((p) => (p.name || p.marketKey) + ": " + p.pick + (p.line != null && String(p.pick).indexOf(String(p.line)) < 0 ? " " + p.line : "") + (p.confidenceGrade || p.confidence ? " (" + (p.confidenceGrade || p.confidence) + ")" : ""));
        const lines = ["ftMarket", "teamAMarket", "teamBMarket", "handicapMarket"].filter((id) => String((document.getElementById(id) || {}).value || "").trim() !== "").length;
        let verified = false, why = "";
        if (snap && run1 && run1.ok) {
          /* wipe everything the capture should carry, then replay it the way a phone would */
          try { selectedTeamIds.A = null; selectedTeamIds.B = null; g_fetchMeta = defaultFetchMeta(); AppState.context.data = defaultMassacreFetchContext(); } catch (_e) {}
          window.__lastEventsA = null; window.__lastEventsB = null; window.__h2hEntryCache = []; window.__h2hGateRows = [];
          Object.keys(snap.fields).forEach((id) => { const el = document.getElementById(id); if (el) el.value = ""; });
          window.__ihFastVerifySnap = snap; window.__ihVerifyReplay = true; /* IH-LEARN-BASE-V1: the replay is a check, not a second learner record */
          try {
            const second = await pickAndFetch();
            if (!second || !second.fast) why = "replay not applied";
            else { const run2 = await runEngine(); const sig2 = window.ihFastRepredict.signature(window.__lastRunFinalPicks); verified = !!(run2 && run2.ok) && sig2 === sig1; if (!verified) why = "replay gave different output rows"; }
          } finally { window.__ihFastVerifySnap = null; window.__ihVerifyReplay = false; }
        } else why = run1 && run1.message ? "run: " + run1.message : "no capture";
        if (snap) { snap.verified = verified; snap.at = Date.now(); }
        return { stats: snap ? snap.nA + "/" + snap.nB : "?", lines, plays, run: run1 && run1.ok ? "ok" : (run1 && run1.message) || "failed", verified, why, snap: verified ? snap : null };
      }, { f, day }).catch((e) => ({ error: String(e && e.message || e).slice(0, 200) }));
      const row = Object.assign({ match: f.home + " v " + f.away, league: f.league, start: new Date(f.start).toISOString() }, r); if (row.snap) { snaps.push(row.snap); row.snapBytes = row.snap.bytes; } delete row.snap;
      out.push(row); console.log(JSON.stringify(row));
    }
  }

  /* AUTO picks: push the tracker to the worker now (the page would otherwise wait for its save timer) */
  let tracker = { skipped: true };
  if (DRY) { await page.evaluate(async () => { try { await flushTrackerSave(); } catch (_e) {} }); await page.waitForTimeout(3000); }
  if (!DRY) tracker = await page.evaluate(async () => {
    try { if (typeof g_trackerSaveTimer !== "undefined" && g_trackerSaveTimer) clearTimeout(g_trackerSaveTimer); await flushTrackerSave(); } catch (e) { return { error: String(e && e.message || e) }; }
    const all = [...(g_trackerState.activePicks || [])]; return { autoPicks: all.filter((p) => p && p.auto === true).length, syncError: g_ihTrackerSyncError ? g_ihTrackerSyncError.msg : null };
  });
  /* IH-LEARN-SYNC-V1: settle the finished games among the learner records, then upload every new or settled record
     before this browser closes (it is thrown away after the run) */
  if (!DRY) {
    learner.settle = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      if (!window.ihOmega || typeof window.ihOmega.catchUpSettle !== "function") return { error: "no settle pass" };
      for (let i = 0; i < 40; i++) { const r = await window.ihOmega.catchUpSettle(true); if (!(r && r.skipped && /already running/.test(String(r.reason)))) return r || { ok: true }; await sleep(3000); }
      return { error: "settle pass busy" };
    }).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
    learner.upload = await page.evaluate(async () => (window.ihRemoteLearner ? await window.ihRemoteLearner.drain(120000) : { error: "no sync" })).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
    /* IH-LEARN-BASE-V1: save the base for the next run */
    learner.saveBase = await (async () => {
      const head = await page.evaluate(() => (window.ihLearnerBase ? window.ihLearnerBase.prepareExport() : null));
      if (!head) return { error: "no learner base support" };
      const rows = [];
      for (let i = 0; i < head.n; i += 300) rows.push(...JSON.parse(await page.evaluate(([a, b]) => window.ihLearnerBase.exportChunk(a, b), [i, 300])));
      head.rows = rows;
      const gz = zlib.gzipSync(Buffer.from(JSON.stringify(head), "utf8"));
      const r = await fetch(baseUrl, { method: "PUT", headers: { "Content-Type": "application/gzip", "X-Engine-User": USER }, body: gz }); count(baseUrl);
      const j = await r.json().catch(() => ({}));
      return { status: r.status, ok: !!j.ok, records: rows.length, duplicateRunsLeftOut: head.left, bytes: gz.length, error: j.error || undefined };
    })().catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
    console.log("Learner records: " + JSON.stringify(learner));
  }
  /* saved stats: verified captures only, sent from here with the PIN lock token */
  const fast = { verified: snaps.length, saved: 0, refused: 0, error: null };
  if (!DRY && snaps.length) {
    let token = lockTok;
    if (!token && process.env.IH_ENGINE_PIN) { try { const u = await fetch(workerBase + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: String(process.env.IH_ENGINE_PIN).trim() }) }); count(workerBase + "/lock/v1/unlock"); const j = await u.json(); token = (j && j.token) || ""; if (!token && j && j.configured) fast.error = "PIN refused by the worker"; } catch (e) { fast.error = "unlock: " + String(e && e.message || e); } }
    for (let i = 0; i < snaps.length; i += 10) {
      try { const res = await fetch(workerBase + "/ih/fast", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, token ? { "X-IH-Lock": token } : {}), body: JSON.stringify({ snaps: snaps.slice(i, i + 10) }) }); count(workerBase + "/ih/fast"); const j = await res.json().catch(() => null); if (j && j.ok) { fast.saved += j.saved || 0; fast.refused += j.refused || 0; } else fast.error = (j && j.error) || ("HTTP " + res.status); }
      catch (e) { fast.error = String(e && e.message || e); }
    }
    if (fast.error === "locked") fast.error = "locked: set the repo secret BB_ENGINE_PIN (the page PIN) so the run can save stats";
  }
  const summary = { at: new Date().toISOString(), dry: DRY, slates, ran: out.length, withLines: out.filter((x) => x.lines).length, plays: out.reduce((s, x) => s + (x.plays ? x.plays.length : 0), 0), verified: snaps.length, skipped: out.filter((x) => x.skipped).length, errors: out.filter((x) => x.error).length, tracker, fast, learner, sportradar: sr, blockedWrites: DRY ? blocked : undefined, workerRequests: wk.n, workerByRoute: wk.by, pageErrors: errors.slice(0, 10) };
  summary.sportradar = { direct: sr.direct, failed: sr.failed, refused: sr.refused };
  if (sr.refused) console.log("Sportradar refused the runner (403): the run stopped early instead of detouring through the worker.");
  console.log("SUMMARY " + JSON.stringify(summary));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Ice hockey whole-slate run\n\n```json\n" + JSON.stringify(summary, null, 1) + "\n```\n\n" + out.map((x) => `- ${x.match} (${x.league}): ${x.error ? "error " + x.error : x.skipped ? "skipped (" + x.skipped + ")" : "stats " + x.stats + "; lines " + x.lines + (x.plays && x.plays.length ? "; AUTO picks: " + x.plays.join(", ") : "; no pick") + "; saved stats " + (x.verified ? "yes" : "no (" + x.why + ")")}`).join("\n") + "\n");
  await browser.close(); srv.close();
  if (!out.length && slates.every((s) => !s.listed)) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
