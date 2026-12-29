"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const { chromium } = require("playwright");
const { endRun, watchOwn } = require("./run-end.js");
/* no request may wait without end */
/* LOCKED NOTE #468: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const fetch = (url, opt) => globalThis.fetch(url, Object.assign({ signal: AbortSignal.timeout(120000) }, opt));
/* a number from the start form: left empty it is the usual one, anything else that is no whole number ends the run */
const numberOf = (name, usual, least) => { const v = String(process.env[name] == null ? "" : process.env[name]).trim(); if (v === "") return usual; if (!/^\d{1,6}$/.test(v) || Number(v) < least) { console.log("::error::" + name + " must be a whole number from " + least + " up, not: " + v.slice(0, 20)); process.exit(1); } return Number(v); };
/* only reading: SHADOW_DRY=1 or true, or --dry. 0, false or nothing is a real run; anything else ends it before a question */
function dryOf() {
  const v = String(process.env.SHADOW_DRY == null ? "" : process.env.SHADOW_DRY).trim().toLowerCase(), odd = process.argv.slice(2).filter((x) => x !== "--dry");
  if (odd.length || !["", "0", "false", "1", "true"].includes(v)) { console.log("::error::Not understood: " + (odd.length ? odd.join(" ") : "SHADOW_DRY=" + v).slice(0, 60) + ". Known are --dry and SHADOW_DRY=1 (only reads)."); process.exit(2); }
  /* LOCKED NOTE #832: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return v === "1" || v === "true" || process.argv.includes("--dry");
}
/* LOCKED NOTE #738: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const ROOT = path.join(__dirname, ".."), MAX = numberOf("SHADOW_MAX", 120, 0), DRY = dryOf();
const HORIZON_H = numberOf("SHADOW_HORIZON_H", 48, 1), RESAVE_MS = (Number(process.env.SHADOW_RESAVE_MIN) || 200) * 60e3;
/* today and tomorrow, not the day after: the end is midnight in Lagos (one hour ahead of UTC, all year) */
const untilOf = (now) => Math.min(now + HORIZON_H * 3600e3, (Math.floor((now + 36e5) / 864e5) + 2) * 864e5 - 36e5);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let rel = ""; try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html"; } catch (_e) { res.writeHead(400); return res.end(); }
      /* LOCKED NOTE #718: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const file = path.join(ROOT, rel); if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(res);
    }).listen(0, "127.0.0.1", () => resolve(srv));
  });
}

(async () => {
  const srv = await serve(); const port = srv.address().port;
  const browser = await chromium.launch(); const page = await browser.newPage();
  /* no step in the page may wait without end: after ten minutes it counts as failed and the run goes on or ends with its report */
  /* LOCKED NOTE #833: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  { const ask = page.evaluate.bind(page); page.evaluate = (fn, arg) => { let timer = 0; return Promise.race([ask(fn, arg), new Promise((_y, no) => { timer = setTimeout(() => no(new Error("no answer from the page within ten minutes")), 600e3); })]).finally(() => clearTimeout(timer)); }; }
  const own = watchOwn(page, (u) => /workers\.dev/.test(u));
  const errors = []; page.on("pageerror", (e) => errors.push(String(e && e.message || e).slice(0, 300)));
  const wk = { n: 0, by: {} }, count = (u) => { wk.n++; const k = new URL(u).pathname + (/[?&]url=/.test(u) ? " (Sportradar proxy)" : ""); wk.by[k] = (wk.by[k] || 0) + 1; };
  page.on("request", (q) => { const u = q.url(); if (/workers\.dev/.test(u)) count(u); });
  const workerBase = await (async () => { const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"); const m = /var IH_WORKER_BASE_URL = "([^"]+)"/.exec(html); return m ? m[1].replace(/\/+$/, "") : null; })();
  if (!workerBase) throw new Error("IH_WORKER_BASE_URL not found in index.html");
  let lockTok = String(process.env.ENGINE_LOCK_TOKEN || "").trim(), lockExp = Date.now() + 11 * 3600e3;
  if (!lockTok && process.env.IH_ENGINE_PIN) {
    try { const u = await fetch(workerBase + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: String(process.env.IH_ENGINE_PIN).trim() }) }); count(workerBase + "/lock/v1/unlock"); const j = await u.json(); if (j && j.token) { lockTok = String(j.token); lockExp = Number(j.exp) || lockExp; } else console.log("unlock refused: " + JSON.stringify(j).slice(0, 120)); } catch (e) { console.log("unlock failed: " + String(e && e.message || e)); }
  }
  if (lockTok) {
    await page.addInitScript((t) => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify(t)); } catch (_e) {} }, { token: lockTok, exp: lockExp });
    const nodeFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => { let u = String(input && input.url ? input.url : input); if (u.indexOf(workerBase + "/") === 0 && u.indexOf("/lock/v1/") < 0) u += (u.includes("?") ? "&" : "?") + "lk=" + encodeURIComponent(lockTok); return nodeFetch(u, init); };
  }
  const USER = (() => { const m = /const TRACKER_FIXED_USER_KEY = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "index.html"), "utf8")); return m ? m[1] : ""; })();
  const baseUrl = workerBase + "/evidence/v1/base?user=" + encodeURIComponent(USER);
  let base = null; const learnBase = { found: false };
  try {
    const r = await fetch(baseUrl, { headers: { "X-Engine-User": USER } }); count(baseUrl);
    if (r.status === 200) { const j = JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString("utf8")); if (j && j.kind === "ih-learner-base" && Array.isArray(j.rows)) { base = j; learnBase.found = true; learnBase.records = j.rows.length; learnBase.savedAt = new Date(Number(j.at) || 0).toISOString(); } }
    else learnBase.status = r.status;
  } catch (e) { learnBase.error = String(e && e.message || e).slice(0, 160); }
  if (base && base.ls && typeof base.ls === "object") {
    const lsRe = /^(IH_OMEGA_STATE_V1|IH_GOD_AUTONOMY_V1|IH_BRAIN_V2|IH_VERIFIED_TUNINGS|IH_CALIBRATION_METRICS|IH_EDGELAB_RELEASE_ALL_V1|IH_EDGELAB_RELEASE_SCOPES_V1|IH_EL_SETTINGS_V1|IH_EL_ALERTED)$/;
    const ls = {}; Object.keys(base.ls).forEach((k) => { if (lsRe.test(k) && typeof base.ls[k] === "string") ls[k] = base.ls[k]; });
    await page.addInitScript((m) => { try { Object.keys(m).forEach((k) => localStorage.setItem(k, m[k])); } catch (_e) {} }, ls);
  }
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
  await page.route(/sportybet\.com/, (r) => r.abort());
  const blocked = {};
  if (DRY) await page.route(/workers\.dev\//, (r) => { const m = r.request().method(); if (m === "GET" || m === "OPTIONS") return r.continue(); const k = m + " " + new URL(r.request().url()).pathname; blocked[k] = (blocked[k] || 0) + 1;
    if (/\/delta/.test(k)) { try { const j = JSON.parse(r.request().postData() || "{}"); blocked.deltaContent = { picks: (j.picks || []).map((p) => (p.auto ? "AUTO " : "OWN ") + (p.signature || "").slice(0, 60)), deletes: (j.deletes || []).length }; } catch (_e) {} }
    return r.abort(); });
  await page.addInitScript(() => { window.IH_SHADOW = true; });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(8000);
  /* Design: a page that stays locked answers nothing: every request would wait for the PIN and the run would end green without a game. It stops at once with a red sign */
  /* LOCKED NOTE #795: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (await page.evaluate(() => { const L = window.__engineLock; return !L || L.mode() !== "legacy" && !L.token(); })) { console.log("::error::The worker is locked for this run, so no game can be predicted."); await browser.close(); srv.close(); process.exit(1); }
  await page.evaluate(() => { const o = document.getElementById("engineLockOverlay"); if (o) o.remove(); });
  let saved = {}; try { const j = await (await fetch(workerBase + "/ih/fast")).json(); count(workerBase + "/ih/fast"); saved = (j && j.rows) || {}; } catch (_e) {}
  /* Design: a prediction saved less than RESAVE_MS ago is left alone while the formula that plays now made it, its lines stand still, its teams have not played and nobody was ruled out (tools/again.mjs) */
  const A = await import("./again.mjs"), why = {}; let rec = { games: new Map(), last: new Map() };
  if (process.env.CF_TOKEN) try { rec = await A.load((await import("./r2-store.mjs")).openStore(), (await import("../worker/lines-sport.js")).PREFIX, Date.now()); } catch (e) { console.log("::warning::The recorded lines could not be read: " + String(e && e.message || e).slice(0, 160)); }
  /* the games whose absences changed, from the list the page itself plays with */
  const absent = new Map(await page.evaluate(async () => { await window.engineAbsences.ready(8000); return ((window.engineAbsences.state.file || {}).games || []).map((g) => [String(g.id), Number(g.since) || 0]); }).catch(() => []));
  /* LOCKED NOTE #830: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const formula = await page.evaluate(() => IHFormula.ID), rated = await page.evaluate(async () => { try { await window.ihRatings.ready(); } catch (_e) {} return !!(window.ihRatings && window.ihRatings.state.file); }).catch(() => false), dueWhy = (f, now) => rated && saved[f.id] && saved[f.id].rt === 0 ? "the ratings came" : A.again(saved[f.id], rec.games.get(String(f.id).replace(/^.*:/, "")), rec.last, now, formula, RESAVE_MS, undefined, absent.get(String(f.id).replace(/^.*:/, "")) || 0), isSaved = (f, now) => !dueWhy(f, now);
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
    base = null;
  }
  if (!DRY) learner.pull = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 30 && !(window.ihRemoteLearner && window.ihRemoteLearner.on()); i++) await sleep(500);
    if (!window.ihRemoteLearner || !window.ihRemoteLearner.on()) return { error: "worker learner sync unavailable" };
    return await window.ihRemoteLearner.pull();
  }).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
  learner.prep = await page.evaluate(async (dry) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = {};
    try {
      if (!dry && window.ihOmega && typeof window.ihOmega.catchUpSettle === "function") {
        for (let i = 0; i < 40; i++) { const r = await window.ihOmega.catchUpSettle(true); if (!(r && r.skipped && /already running/.test(String(r.reason)))) { out.settle = r || { ok: true }; break; } await sleep(3000); }
      }
      out.train = window.ihLearnerBase ? await window.ihLearnerBase.train() : null;
      const t0 = Date.now();
      if (window.ihOmega && window.ihOmega._internals && window.ihOmega._internals.runNow) {
        /* a run that is still busy answers at once: the wait is counted in minutes, not in tries */
        /* LOCKED NOTE #467: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const before = (window.ihOmega.state().lab || {}).lastRunAt || 0, end = Date.now() + 20 * 60000;
        while (Date.now() < end) {
          await Promise.race([window.ihOmega._internals.runNow(), sleep(Math.max(1000, end - Date.now()))]);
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

  const out = [], snaps = [], slates = [], ready = [], names = new Map(); let left = MAX; const doneIds = new Set();
  for (const day of [0, 1, 2]) {
    if (left <= 0 || sr.refused) break;
    const slate = await page.evaluate(async ({ day, until }) => {
      const ls = document.getElementById("leagueSelect"); if (ls) ls.value = "";
      await loadFixtures(day);
      const now = Date.now(), fs = document.getElementById("fixtureSelect");
      const all = Array.from(fs.options).filter((o) => o.value).map((o) => { const n = Number(o.dataset.eventTimestamp); return { id: o.value, league: o.dataset.league || "", name: ihTrackerLeagueLabel(o.dataset.league || "") || "", home: o.dataset.home || "", away: o.dataset.away || "", start: n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(o.dataset.eventDate || "") }; });
      const box = document.getElementById("hockeyCatalogStatus"), said = box ? String(box.textContent || "").trim() : "";
      return { day, unread: !all.length && /^❌/.test(said) ? said.slice(2, 162) : "", listed: all.length, due: all.filter((f) => f.start > now + 30 * 60e3 && f.start < until) };
    }, { day, until: untilOf(Date.now()) });
    const now = Date.now(), due = slate.due.filter((f) => !doneIds.has(f.id));
    const open = due.filter((f) => !isSaved(f, now)), fresh = open.slice().sort((a, b) => a.start - b.start).slice(0, left);
    for (const x of due) names.set(String(x.id).replace(/^.*:/, ""), x); slates.push({ day, unread: slate.unread, listed: slate.listed, due: due.length, alreadySaved: due.length - open.length, ran: fresh.length });
    left -= fresh.length; for (const f of fresh) { const w = dueWhy(f, now); why[w] = (why[w] || 0) + 1; }
    console.log(`${["today", "tomorrow", "the day after"][day]}: matches listed ${slate.listed}; starting by the end of tomorrow ${due.length}; stats saved < ${RESAVE_MS / 60e3} min ago ${slates[slates.length - 1].alreadySaved}; running ${fresh.length}; games with recorded lines ${rec.games.size}; why so far ${JSON.stringify(why)}`);
    for (const f of fresh) {
      /* LOCKED NOTE #244: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (f.start - Date.now() < 30 * 60e3) { out.push({ match: f.home + " v " + f.away, league: f.league, start: new Date(f.start).toISOString(), skipped: "inside the 30-minute lead when reached" }); continue; }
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
        if (!first || first.ok !== true) return { skipped: "stats: " + String(first && (first.error || first.reason) || "fetch failed").slice(0, 420) };
        const snap = window.ihFastRepredict.capture();
        const run1 = await runEngine(); if (run1 && run1.ok) ihMidLineCheck(f.id); const rows1 = window.__lastRunFinalPicks, sig1 = window.ihFastRepredict.signature(rows1);
        /* Design: every output row of the first run is saved with the stats, NO PLAY rows included, so a page shows the prediction without running it */
        if (snap) { snap.picks = window.ihFastRepredict.savedPicks(window.__lastRunFinalPicks); snap.mode = engineRule.tag(); }
        const plays = (window.__lastRunFinalPicks || []).filter((p) => !!p.confidence && p.trackable !== false && p.marketKey !== "winner_total").map((p) => (p.name || p.marketKey) + ": " + p.pick + (p.line != null && String(p.pick).indexOf(String(p.line)) < 0 ? " " + p.line : "") + (p.confidenceGrade || p.confidence ? " (" + (p.confidenceGrade || p.confidence) + ")" : ""));
        const lines = ["ftMarket", "teamAMarket", "teamBMarket", "handicapMarket"].filter((id) => String((document.getElementById(id) || {}).value || "").trim() !== "").length;
        let verified = false, why = "";
        if (snap && run1 && run1.ok) {
          try { selectedTeamIds.A = null; selectedTeamIds.B = null; g_fetchMeta = defaultFetchMeta(); AppState.context.data = defaultMassacreFetchContext(); } catch (_e) {}
          window.__lastEventsA = null; window.__lastEventsB = null; window.__h2hEntryCache = []; window.__h2hGateRows = [];
          Object.keys(snap.fields).forEach((id) => { const el = document.getElementById(id); if (el) el.value = ""; });
          window.__ihFastVerifySnap = snap; window.__ihVerifyReplay = true;
          try {
            const second = await pickAndFetch();
            if (!second || !second.fast) why = "replay not applied";
            else { const run2 = await runEngine(); const sig2 = window.ihFastRepredict.signature(window.__lastRunFinalPicks); verified = !!(run2 && run2.ok) && sig2 === sig1; if (!verified) why = "replay gave different output rows"; }
          } finally { window.__ihFastVerifySnap = null; window.__ihVerifyReplay = false; }
        } else why = run1 && run1.message ? "run: " + run1.message : "no capture";
        if (snap) { snap.verified = verified; snap.at = Date.now(); if (!(window.ihRatings && window.ihRatings.state.file)) snap.rt = 0; /* made without the team ratings: once more when they are there */ }
        return { m: window.ihFastRepredict.savedPicks(rows1).map((p) => ({ p: p.play ? 1 : 0, w: p.why || "" })), stats: snap ? snap.nA + "/" + snap.nB : "?", lines, plays, run: run1 && run1.ok ? "ok" : (run1 && run1.message) || "failed", verified, why, snap: verified ? snap : null };
      }, { f, day }).catch((e) => ({ error: String(e && e.message || e).slice(0, 200) }));
      const row = Object.assign({ match: f.home + " v " + f.away, league: f.league, start: new Date(f.start).toISOString() }, r); if (row.snap) { snaps.push(row.snap); row.snapBytes = row.snap.bytes; } delete row.snap;
      ready.push({ id: String(f.id).replace(/^.*:/, ""), l: f.name || f.league, t: f.start, at: Date.now(), names: [f.home, f.away], failed: row.error ? "broke: " + row.error : row.skipped || (row.run && row.run !== "ok" ? "run: " + row.run : ""), m: row.m || [] }); delete row.m;
      out.push(row); console.log(JSON.stringify(row));
    }
  }

  let tracker = { skipped: true };
  if (DRY) { await page.evaluate(async () => { try { await flushTrackerSave(); } catch (_e) {} }); await page.waitForTimeout(3000); }
  if (!DRY) tracker = await page.evaluate(async () => {
    try { if (typeof g_trackerSaveTimer !== "undefined" && g_trackerSaveTimer) clearTimeout(g_trackerSaveTimer); await flushTrackerSave(); } catch (e) { return { error: String(e && e.message || e) }; }
    const all = [...(g_trackerState.activePicks || [])]; return { autoPicks: all.filter((p) => p && p.auto === true).length, middleLine: Object.assign({ stillBeside: all.filter((p) => p && String(p.resultStatus || "pending").toLowerCase() === "pending" && ihScheduledFixtureStartMs(p) > Date.now() && ihOffMidLine(p.line, p.midLine)).length }, g_ihMidFix), syncError: g_ihTrackerSyncError ? g_ihTrackerSyncError.msg : null };
  });
  if (!DRY) {
    learner.settle = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      if (!window.ihOmega || typeof window.ihOmega.catchUpSettle !== "function") return { error: "no settle pass" };
      for (let i = 0; i < 40; i++) { const r = await window.ihOmega.catchUpSettle(true); if (!(r && r.skipped && /already running/.test(String(r.reason)))) return r || { ok: true }; await sleep(3000); }
      return { error: "settle pass busy" };
    }).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
    learner.upload = await page.evaluate(async () => (window.ihRemoteLearner ? await window.ihRemoteLearner.drain(120000) : { error: "no sync" })).catch((e) => ({ error: String(e && e.message || e).slice(0, 160) }));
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
  const fast = { verified: snaps.length, saved: 0, refused: 0, error: null };
  if (!DRY && snaps.length) {
    let token = lockTok;
    if (!token && process.env.IH_ENGINE_PIN) { try { const u = await fetch(workerBase + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: String(process.env.IH_ENGINE_PIN).trim() }) }); count(workerBase + "/lock/v1/unlock"); const j = await u.json(); token = (j && j.token) || ""; if (!token && j && j.configured) fast.error = "PIN refused by the worker"; } catch (e) { fast.error = "unlock: " + String(e && e.message || e); } }
    for (let i = 0; i < snaps.length; i += 10) {
      try { const res = await fetch(workerBase + "/ih/fast", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, token ? { "X-IH-Lock": token } : {}), body: JSON.stringify({ snaps: snaps.slice(i, i + 10) }) }); count(workerBase + "/ih/fast"); const j = await res.json().catch(() => null); if (j && j.ok) { fast.saved += j.saved || 0; fast.refused += j.refused || 0; } else fast.error = (j && j.error) || ("HTTP " + res.status); }
      catch (e) { fast.error = String(e && e.message || e); }
    }
    /* LOCKED NOTE #654: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (fast.error === "locked") fast.error = "locked: set the repo secret IH_ENGINE_PIN (the page PIN) so the run can save stats";
  }
  const summary = { at: new Date().toISOString(), dry: DRY, slates, ran: out.length, withLines: out.filter((x) => x.lines).length, plays: out.reduce((s, x) => s + (x.plays ? x.plays.length : 0), 0), grades: out.reduce((m, x) => { (x.plays || []).forEach((t) => { const g = (/\(([ABC])\)$/.exec(t) || [])[1] || "?"; m[g] = (m[g] || 0) + 1; }); return m; }, {}), formula, verified: snaps.length, skipped: out.filter((x) => x.skipped).length, errors: out.filter((x) => x.error).length, tracker, fast, learner, sportradar: sr, blockedWrites: DRY ? blocked : undefined, workerRequests: wk.n, workerByRoute: wk.by, pageErrors: errors.slice(0, 10) };
  summary.sportradar = { direct: sr.direct, failed: sr.failed, refused: sr.refused };
  if (sr.refused) console.log("Sportradar refused the runner (403): the run stopped early instead of detouring through the worker.");
  console.log("SUMMARY " + JSON.stringify(summary));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Ice hockey whole-slate run\n\n```json\n" + JSON.stringify(summary, null, 1) + "\n```\n\n" + out.map((x) => `- ${x.match} (${x.league}): ${x.error ? "error " + x.error : x.skipped ? "skipped (" + x.skipped + ")" : "stats " + x.stats + "; lines " + x.lines + (x.plays && x.plays.length ? "; AUTO picks: " + x.plays.join(", ") : "; no pick") + "; saved stats " + (x.verified ? "yes" : "no (" + x.why + ")")}`).join("\n") + "\n");
  /* the games that were not run now lie ready from an earlier run: their rows as the app gets them */
  if (process.env.SLATE_FILE) { let kept = {}; try { const j = await (await fetch(workerBase + "/ih/fast?picks=1")).json(); count(workerBase + "/ih/fast"); kept = (j && j.rows) || {}; } catch (e) { console.log("::warning::The saved predictions could not be read: " + String(e && e.message || e).slice(0, 120)); } const ran = new Set(ready.map((x) => x.id));
    for (const [id, f] of names) if (!ran.has(id) && kept[id]) ready.push({ id, l: f.name || f.league, t: f.start, at: Number(kept[id].at), names: [f.home, f.away], failed: "", m: (kept[id].picks || []).map((p) => ({ p: p.play ? 1 : 0, w: p.why || "" })) }); }
  /* what lies ready now, for tools/slate-report.mjs: only on this machine, never printed */
  /* LOCKED NOTE #354: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (process.env.SLATE_FILE) fs.writeFileSync(process.env.SLATE_FILE, JSON.stringify(ready));
  await browser.close(); srv.close();
  if (!out.length && slates.every((s) => !s.listed)) process.exitCode = 1;
  /* LOCKED NOTE #520: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const up = learner.upload || {}; if (endRun({ dry: DRY, asked: own.asked, lost: own.lost, useful: out.filter((x) => x.lines).length, unread: slates.length && slates.every((x) => x.unread) ? slates[0].unread : "", games: out.filter((x) => !/^inside the 30/.test(x.skipped || "")).length, errors: out.filter((x) => x.error || /^match not in/.test(x.skipped || "")).length, saves: [{ what: "loaded statistics", made: fast.verified, kept: fast.saved, why: fast.error }, { what: "learner records", made: up.error ? 1 : up.left, kept: up.uploaded, why: up.error }, { what: "picks", made: tracker.error || tracker.syncError ? 1 : 0, kept: 0, why: tracker.error || tracker.syncError }] })) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
