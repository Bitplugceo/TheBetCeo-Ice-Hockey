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
 
