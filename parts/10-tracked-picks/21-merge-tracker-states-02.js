/* PART of index.html. */
function eventStillHasPendingPicks(eventId, exceptPick) {
  const eid = String(eventId || "");
  if (!eid) return false;
   
  const active = Array.isArray(AppState?.tracker?.state?.activePicks)
    ? AppState.tracker.state.activePicks
    : [];
   
  return active.some((p) => {
    if (!p || p === exceptPick) return false;
    if (String(p.eventId || "") !== eid) return false;
    return String(p.resultStatus || "pending").toLowerCase() === "pending";
  });
}

 
 
function isPeriodAutoSettleMarket(marketKey) {
  const mk = String(marketKey || "").toLowerCase();
  return mk === "p1" || mk === "q1";
}

function lockDeletedPickKeys(keys) {
  if (!g_deletedSigLock) g_deletedSigLock = new Set();
  (keys || []).filter(Boolean).forEach((s) => g_deletedSigLock.add(String(s)));
  if (!AppState?.tracker?.state) return;
   
  if (!Array.isArray(AppState.tracker.state.deletedSignatures)) {
    AppState.tracker.state.deletedSignatures = [];
  }
   
  (keys || []).filter(Boolean).forEach((s) => {
    const key = String(s);
     
    if (!AppState.tracker.state.deletedSignatures.includes(key)) {
      AppState.tracker.state.deletedSignatures.push(key);
    }
  });
}
 
/* "sr:match:123|…" and "123|…" are the same game */
function ihKeyTwins(key) {
const s = String(key), other = /(^|\|)sr:match:\d+(?=\|)/.test(s) ? s.replace(/(^|\|)sr:match:(\d+)(?=\|)/, "$1$2") : s.replace(/^((?:[a-z][a-z0-9_]*\|)?)(\d{5,})(?=\|)/i, "$1sr:match:$2");
return other === s ? [ s ] : [ s, other ];
}
function isPickDeleted(pick, deletedList = []) {
  if (!pick) return false;
  if (ihIsPermaDeletedPick(pick)) return true;
  if (typeof ihTk3IsTomb === "function" && ihTk3IsTomb(pick)) return true;
   
  const deletedSet = new Set(
    [...(deletedList || []), ...(g_deletedSigLock ? [...g_deletedSigLock] : [])].filter(Boolean),
  );
  if (!deletedSet.size) return false;
  return collectTrackedPickKeys(pick).some((key) => ihKeyTwins(key).some((k) => deletedSet.has(k)));
}
 
