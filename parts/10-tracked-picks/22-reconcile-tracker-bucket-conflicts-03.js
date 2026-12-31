/* PART of index.html. */
function archiveExpiredTrackedPicks() {
   
  const active = Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks
    : [];
   
  const archived = Array.isArray(AppState.tracker.state.archivedPicks)
    ? AppState.tracker.state.archivedPicks
    : [];
  const now = Date.now();
  const cutoffMs = TRACKER_SETTLED_VISIBLE_MS;
   
  const stripHeavyData = (pick) => {
    const lean = { ...pick };
     
    if (lean.diagnostics) {
       
      lean.godsEyeMemory = {
        netA: lean.diagnostics.netA,
        netB: lean.diagnostics.netB,
      };
    }
    delete lean.diagnostics;
    delete lean.massacre;
    delete lean.trackerFeedback;
    delete lean.teamMemory;
    delete lean.intelligence;
    delete lean.shadowIntelligence;
    return lean;
  };
  const keepActive = [];
  const moveToArchived = [];
  let changed = false;
  const pruneCutoffMs = IH_CONFIG.limits.archivePruneDays * 24 * 60 * 60 * 1000;
   
  active.forEach((pick) => {
    const p = ensureTrackedPickKeys({ ...pick });
    const isSettled = ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase());
    const gameTs = safeParseDate(p.eventDate) || safeParseDate(p.createdAt) || 0;
    const settledTs = safeParseDate(p.settledAt) || safeParseDate(p.manualSettledAt) || 0;
    const refTs = isSettled ? (settledTs > 0 && settledTs <= now ? settledTs : gameTs > 0 && gameTs <= now ? gameTs : 1) : gameTs;
    const isExpired = refTs > 0 && now - refTs >= cutoffMs;
    const isGhost = isSettled && gameTs > 0 && (now - gameTs) / (1000 * 60 * 60 * 24) > 7;
     
    if ((isSettled && isExpired) || isGhost) {
      moveToArchived.push(stripHeavyData(p));
      changed = true;
    }   else {
      keepActive.push(p);
    }
  });
   
  if (changed) {
    const seen = new Set(archived.filter(Boolean).map(p => makeTrackedSignature(p)));
moveToArchived.forEach((p) => {
      const sig = makeTrackedSignature(p);
       
      if (sig && !seen.has(sig)) {
        seen.add(sig);
        archived.unshift(p);
      }
    });
    AppState.tracker.state.activePicks = keepActive;
     
    AppState.tracker.state.archivedPicks = archived
      .filter((p) => {
        const ts = safeParseDate(p.eventDate || p.createdAt);
        return ts === 0 || now - ts < pruneCutoffMs;
      })
      .slice(0, TRACKER_ARCHIVED_LIMIT);
    rebuildTrackerStats();
    saveTrackerStateToLocal().catch(() => {});  
  }
   
  if (g_settlementDebugLog.size > 200) {
     
    [...g_settlementDebugLog.keys()]
      .slice(0, g_settlementDebugLog.size - 150)
      .forEach((k) => g_settlementDebugLog.delete(k));
  }
  return changed;
}
