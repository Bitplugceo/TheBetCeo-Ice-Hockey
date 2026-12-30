/* PART of index.html. */
 
function mergeTrackerActivePicks(
  localActive = [],
  serverActive = [],
  localArchived = [],
  deletedSignatures = [],
) {
  const resolveTrackedPick = ihResolveReady; /* every pick below was prepared just before */
  const merged = new Map();
  const settledArchivedKeys = new Map();
  /* Design: a pick set back to open after its result was saved stays open. */
  const takenBack = (p) => {
    const s = settledArchivedKeys.get(makeTrackerActiveMergeKey(p)), at = isTrackedPickSettled(p) ? 0 : safeParseDate(p.manualReopenedAt) || 0;
    return !!s && at > Math.max(safeParseDate(s.settledAt) || 0, safeParseDate(s.manualSettledAt) || 0);
  };
   
  (localArchived || []).forEach((raw) => {
    const pick = ensureTrackedPickKeys(raw || {});
    if (!isTrackedPickSettled(pick) || isPickDeleted(pick, deletedSignatures)) return;
    const slotKey = makeTrackerActiveMergeKey(pick);
    if (slotKey) settledArchivedKeys.set(slotKey, pick);
  });
   
  (localActive || []).forEach((raw) => {
    const pick = ensureTrackedPickKeys(raw || {});
    if (isPickDeleted(pick, deletedSignatures)) return;
const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
if (key) merged.set(key, merged.has(key) ? resolveTrackedPick(merged.get(key), pick) : pick);
  });
   
  (serverActive || []).forEach((raw) => {
    const pick = ensureTrackedPickKeys(raw || {});
    if (isPickDeleted(pick, deletedSignatures)) return;
    const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!key) return;
    const slotKey = makeTrackerActiveMergeKey(pick);
    if (slotKey && settledArchivedKeys.has(slotKey) && !takenBack(pick)) return;
     
    if (!merged.has(key)) {
      merged.set(key, pick);
    }   else {
      merged.set(key, resolveTrackedPick(merged.get(key), pick));
    }
  });
   

  return ihKeepActive([...merged.values()]
    .filter((p) => isTrackedPickSettled(p) || !settledArchivedKeys.has(makeTrackerActiveMergeKey(p)) || takenBack(p))
    .sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)));
}
 
function mergeTrackerArchivedPicks(
  localArchived = [],
  serverArchived = [],
  deletedSignatures = [],
) {
  const resolveTrackedPick = ihResolveReady; /* every pick below was prepared just before */
  const merged = new Map();
   
  (localArchived || []).forEach((raw) => {
    const pick = ensureTrackedPickKeys(raw || {});
    if (isPickDeleted(pick, deletedSignatures)) return;
    const key = makeTrackedSignature(pick);
if (key) merged.set(key, merged.has(key) ? resolveTrackedPick(merged.get(key), pick) : pick);
  });
   
  (serverArchived || []).forEach((raw) => {
    const pick = ensureTrackedPickKeys(raw || {});
    if (isPickDeleted(pick, deletedSignatures)) return;
    const key = makeTrackedSignature(pick);
    if (!key) return;
     
    if (!merged.has(key)) {
      merged.set(key, pick);
    }   else {
      merged.set(key, resolveTrackedPick(merged.get(key), pick));
    }
  });
   
  return [...merged.values()]
    .sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a))
    .slice(0, TRACKER_ARCHIVED_LIMIT);
}
 
function isTrackedPickSettled(pick) {
  const status = String(pick?.resultStatus || "pending").toLowerCase();
  return status === "win" || status === "loss" || status === "push";
}
 
function choosePreferredBucketPick(existingPick, incomingPick) {
  const current = ensureTrackedPickKeys(existingPick || {});
  const incoming = ensureTrackedPickKeys(incomingPick || {});
  const currManual = safeParseDate(current.manualSettledAt);
  const incManual = safeParseDate(incoming.manualSettledAt);
   
  if (currManual || incManual) {
    if (currManual > incManual) return current;
    if (incManual > currManual) return incoming;
  }
  const currentWeight = getPickStateWeight(current.resultStatus);
  const incomingWeight = getPickStateWeight(incoming.resultStatus);
  if (incomingWeight > currentWeight) return incoming;
  return current;
}
 
function reconcileTrackerBucketConflicts(activePicks = [], archivedPicks = [], ready) {
  /* ready: every pick was prepared just before */
  const active = Array.isArray(activePicks) ? (ready === true ? activePicks : activePicks.map((p) => ensureTrackedPickKeys(p))) : [];
   
  const archived = Array.isArray(archivedPicks)
    ? (ready === true ? archivedPicks : archivedPicks.map((p) => ensureTrackedPickKeys(p)))
    : [];
  const archivedBySlot = new Map();
   
  archived.forEach((pick) => {
    const slotKey = makeTrackerActiveMergeKey(pick);
    if (!slotKey) return;
     
    if (!archivedBySlot.has(slotKey)) {
      archivedBySlot.set(slotKey, pick);
      return;
    }
    archivedBySlot.set(slotKey, choosePreferredBucketPick(archivedBySlot.get(slotKey), pick));
  });
  const activeBySlot = new Map();
   
  active.forEach((pick) => {
    const slotKey = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!slotKey) return;
    const archivedPick = archivedBySlot.get(makeTrackerActiveMergeKey(pick));
     
    if (archivedPick) {
      const activeManual = safeParseDate(pick.manualSettledAt);
      const archivedManual = safeParseDate(archivedPick.manualSettledAt);
       
      if (activeManual && activeManual > archivedManual) {
        archivedBySlot.delete(makeTrackerActiveMergeKey(pick));
      }   else {
        const archivedSettled = isTrackedPickSettled(archivedPick);
        const activeSettled = isTrackedPickSettled(pick);
        if (archivedSettled && !activeSettled) return;
         
        if (archivedSettled && activeSettled) {
           
          const _archiveTs = safeParseDate(
            archivedPick.settledAt || archivedPick.eventDate || archivedPick.createdAt,
          );
          const _cutoffMs = TRACKER_SETTLED_VISIBLE_MS;
          if (safeParseDate(pick.settledAt || pick.manualSettledAt) > _archiveTs) { const better = choosePreferredBucketPick(pick, archivedPick); if (better !== archivedPick && archivedPick.manualSettled !== true) { archivedBySlot.set(makeTrackerActiveMergeKey(pick), better); const at = archived.indexOf(archivedPick); if (at >= 0) archived[at] = better; if (_archiveTs === 0 || Date.now() - _archiveTs >= _cutoffMs) return; } }
          if (_archiveTs === 0 || Date.now() - _archiveTs >= _cutoffMs) return;
          const preferred = choosePreferredBucketPick(pick, archivedPick);
          if (preferred === archivedPick) return;
        }
      }
    }
     
    if (!activeBySlot.has(slotKey)) {
      activeBySlot.set(slotKey, pick);
      return;
    }
    activeBySlot.set(slotKey, choosePreferredBucketPick(activeBySlot.get(slotKey), pick));
  });
   
  const keepActive = ihKeepActive([...activeBySlot.values()]
    .sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)));
  const keepActiveBySlot = new Map();
   
  keepActive.forEach((pick) => {
    const slotKey = makeTrackerActiveMergeKey(pick);
    if (!slotKey) return;
    keepActiveBySlot.set(slotKey, pick);
  });
   
  const keepArchived = archived.filter((pick) => {
    const slotKey = makeTrackerActiveMergeKey(pick);
    if (!slotKey) return true;
    if (keepActiveBySlot.get(slotKey)) return false;
    return true;
  });
   
  return {
    activePicks: keepActive,
    archivedPicks: mergeTrackerArchivedPicks([], keepArchived),
  };
}
 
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
