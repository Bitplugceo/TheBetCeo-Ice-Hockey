/* PART of index.html. */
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
 
