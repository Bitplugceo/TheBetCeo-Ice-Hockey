/* PART of index.html. */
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

 
 
