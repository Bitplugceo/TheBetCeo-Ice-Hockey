/* PART of index.html. */

 
 
window.AFDB = AFDB;

 
 
window.openVisualReportFromDebug = function () {
  if (typeof AFDB !== "undefined" && typeof AFDB.close === "function") AFDB.close();
  if (typeof openTrackerModal === "function") openTrackerModal();
  if (typeof setTrackerModalView === "function") setTrackerModalView("report");
};

 
 
function openEngineErrorDebug() {
  renderHeaderErrorState();
   
  if (typeof AFDB !== "undefined" && typeof AFDB.open === "function") {
    AFDB.open();
    return;
  }
   
  if (typeof openTrackerModal === "function") {
    openTrackerModal();
    if (typeof setTrackerModalView === "function") setTrackerModalView("debug");
  }
}

 
 
function applyGlobalEngineAlertState() {
  const on = !!(AppState.ui && AppState.ui.alertNeedsReview);
   
  try {
     
    if (on) document.body.classList.add("engine-alert");
    else document.body.classList.remove("engine-alert");
  } catch (_e) {}
  renderHeaderErrorState();
  if (typeof updateTrackerInsightsButton === "function") updateTrackerInsightsButton();
}

 
 
function triggerGlobalEngineAlert(line = "") {
   
  

  try {
    const _sig = window.__abortSignal;
    if (!/UNHANDLED PROMISE REJECTION|crashed:/.test(String(line || "")) && /fetch|summary|proxy|direct skipped|abort/i.test(String(line || "")) && (!_sig || _sig.aborted) && window.__ihMatchGen) return;
  } catch (_e) {}
  if (line) AppState.ui.alertLastLine = String(line);
  if (line && ownAlarmText(line)) AppState.ui.alertOwnLine = String(line);
  AppState.ui.alertNeedsReview = true;
   
  try {
    document.body.classList.add("engine-alert");
    const btn = document.getElementById("headerErrorBtn");
     
    if (btn) {
      btn.classList.add("active");
      btn.style.display = "";
      btn.style.opacity = "1";
      btn.style.pointerEvents = "auto";
      btn.title = String(AppState.ui.alertLastLine || "Engine error — review");
    }
  } catch (_e) {}
}

 
 
/* an alarm about the storage or a crash stays until it is solved: a new match or a new run does not take it away. The Clear button does, and a save that works again takes back its own. */
function ownAlarmText(t) { return /storage failure|storage blocked|local storage failed|crashed:|could not be saved|model safety stop|\[archive\]/i.test(String(t || "")); }
function ownAlarm() { return ownAlarmText(AppState.ui.alertOwnLine) || ownAlarmText(AppState.ui.alertLastLine); }
function storageAlarmSolved() { if (AppState.ui.alertNeedsReview && /storage failure|storage blocked|local storage failed|could not be saved/i.test(String(AppState.ui.alertOwnLine || AppState.ui.alertLastLine || ""))) acknowledgeGlobalEngineAlert(true); }
function acknowledgeGlobalEngineAlert(all) {
  if (all !== true && AppState.ui.alertNeedsReview && ownAlarm()) return;
  AppState.ui.alertNeedsReview = false;
  AppState.ui.alertLastLine = "";
  AppState.ui.alertOwnLine = "";
  applyGlobalEngineAlertState();
}

 
 
function ihRdLimiter(max) {
  let active = 0;
  const queue = [];
   
  const next = () => {
    if (active >= max || !queue.length) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve().then(fn).then(resolve, reject).finally(() => { active--; next(); });
  };
  return (fn) => new Promise((resolve, reject) => { queue.push({ fn, resolve, reject }); next(); });
}

 
 
var IH_RD_FETCH_POOL = 8;

 
 
function raidLog(event, data) {
  const payload = Object.assign({ event, ts: Date.now() }, data || {});
   
  const level = /fatal|error|timeout|missing|failed/i.test(event)
    ? "ERROR"
    : /complete|verdict|passed/i.test(event)
      ? "VERDICT"
      : "INFO";
  engineDebug(`Military Raid: ${event}`, payload);
   
  if (typeof AFDB !== "undefined" && typeof AFDB.log === "function") {
    AFDB.log(level, "RAID", event, payload);
  }
  return payload;
}

 
 
/* Design: one tap repairs all that can be repaired (shared/raid.js runs the steps, most of them at the same time) */
async function triggerTrackerMilitaryRaid() {
  const all = () => [...(AppState.tracker.state.activePicks || []), ...(AppState.tracker.state.archivedPicks || [])].filter(Boolean);
  const open = () => all().filter((p) => String(p.resultStatus || "pending").toLowerCase() === "pending"), games = () => new Set(open().map((p) => String(p.eventId)));
  const known = games();
  let held = [];
  try {
    return await window.engineRaid.run({
      log: raidLog,
      open: () => Array.from(new Set(open().map((p) => String(p.signature || p.id || p.eventId + "|" + p.marketKey + "|" + p.side)))),
      first: [
        ["free what is stuck", () => {
          if (g_refreshTrackedPicksInFlight && Date.now() - (window.__ihRefreshStartedAt || 0) > 30000) g_refreshTrackedPicksInFlight = false;
          g_ihResultAskedAt.clear(); g_ihFinalAsked.clear();
        }],
        ["double picks", () => {
          const r = reconcileTrackerBucketConflicts(AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks);
          AppState.tracker.state.activePicks = r.activePicks; AppState.tracker.state.archivedPicks = r.archivedPicks;
          g_ihRdSaveHold = { count: 0, picks: [] };
        }],
      ],
      jobs: [
        ["results", () => refreshTrackedPickResults()],
        ["live games", () => freshLiveGameClocks()],
        ["picks saved on the server", async () => {
          await hydrateTrackedPicks(false); if (g_ihHydrateMiss) throw new Error("the server did not hand out the picks");
          if (![...games()].some((g) => !known.has(g))) return;
          await Promise.resolve(_liveClockPollPromise).catch(() => {});
          await Promise.all([refreshTrackedPickResults(), pollLiveGameClocks()]);
        }],
        ["old storage keys", async () => (await purgeZombieTrackerStorageKeys(getTrackerLocalStateStableKey())).purged],
        ["newest ratings", () => window.ihRatings && window.ihRatings.pull(true)],
      ],
      last: [
        ["archive", () => { if (g_ihRdSaveHold) held = g_ihRdSaveHold.picks; g_ihRdSaveHold = null; archiveExpiredTrackedPicks(); }],
        ["counts", () => { rebuildTrackerStats(); const now = games(); [...g_liveGameStatus.keys()].forEach((id) => { if (!now.has(String(id))) g_liveGameStatus.delete(id); }); }],
        ["redraw", () => { renderTrackedPicks(); if (isTrackerReportView()) renderTrackerAnalytics(); }],
        ["save", () => forceTrackerSaveNow(held)],
      ],
      after: [["check of the sources", () => typeof AFDB !== "undefined" && typeof AFDB.runTestFetch === "function" && AFDB.runTestFetch()]],
    });
  } finally { g_ihRdSaveHold = null; }
}

 
 
function getDebugSeverity(line) {
  const text = String(line || "").toLowerCase();
  if (!text) return "";
   
  if (
    text.includes("normal fallback") ||
    text.includes("worker path unavailable") ||
    text.includes("direct path miss") ||
    text.includes("short worker fallback") ||
    text.includes("direct allowlisted hosts") ||
    text.includes("worker fetch failed, trying direct")
  ) {
    /* the harmless words are taken out first; what is left decides */
    const rest = ["normal fallback", "worker path unavailable", "direct path miss", "short worker fallback", "direct allowlisted hosts", "worker fetch failed, trying direct"].reduce((t, w) => t.split(w).join(" "), text);
    if (/"[a-z0-9_]*(?:fail|error|mismatch|reject)[a-z0-9_]*"\s*:\s*(?:[1-9]\d*|true)/.test(rest) || /\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection)\b/.test(rest)) return "error";
    return "ok";
  }
   
  if (
    /\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection|runtime|uncaught|exception|invalid state|invalid operation|missing competition data)\b/.test(
      text,
    )
  ) {
    return "error";
  }
  if (/\b(warning|warn|fallback|watch|pending)\b/.test(text)) return "warn";
   
  if (/\b(settled|success|pass|snapshot|merged|response|push start|complete|verified)\b/.test(text))
    return "ok";
  return "";
}

 
 
function getDebugSeverityClass(line) {
  const severity = getDebugSeverity(line);
  if (severity === "error") return "debug-critical";
  if (severity === "warn") return "debug-warn";
  if (severity === "ok") return "debug-ok";
  return "";
}
 
function prioritizeDebugLines(lines = [], limit = 10) {
  const rank = { error: 0, warn: 1, ok: 2, "": 3 };
   
  return (Array.isArray(lines) ? lines : [])
    .filter((line) => {
      const text = line.toLowerCase();
       
      const isSpam =
        text.includes("push start") ||
        text.includes("flush save") ||
        text.includes("apply response") ||
        text.includes("settle/sync") ||
        text.includes("state found") ||
        text.includes("state loaded") ||
        text.includes("merged state");
       
      return (
        !isSpam || text.includes("error") || text.includes("failed") || text.includes("level 2")
      );
    })
    .map((line, index) => ({ line, index, severity: getDebugSeverity(line) }))
    .sort((a, b) => {
       
      if (a.line.toLowerCase().includes("level 2") && !b.line.toLowerCase().includes("level 2"))
        return -1;
       
      if (!a.line.toLowerCase().includes("level 2") && b.line.toLowerCase().includes("level 2"))
        return 1;
      const diff = (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .slice(0, limit)
    .map((row) => {
      const stackSplit = row.line.indexOf(" | Stack:");
       
      if (stackSplit !== -1) {
        const msgPart = row.line.substring(0, stackSplit);
         
        const stackPart = row.line
          .substring(stackSplit + 9)
          .trim()
          .replace(/\\n/g, "\n");
        return `${msgPart}\n\n${stackPart}`;
      }
      const jsonSplit = row.line.indexOf(" | {");
       
      if (jsonSplit !== -1) {
         
        try {
          const msgPart = row.line.substring(0, jsonSplit);
          const jsonPart = row.line.substring(jsonSplit + 3);
          const parsed = JSON.parse(jsonPart);
          return msgPart + "\n" + JSON.stringify(parsed, null, 2);
        } catch (e) {
          return row.line;
        }
      }
      return row.line;
    });
}
