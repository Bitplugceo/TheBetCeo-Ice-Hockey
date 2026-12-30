/* PART of index.html. */
 
/* ready: both picks come straight from ensureTrackedPickKeys and are not prepared a second time */
const ihResolveReady = (a, b) => resolveTrackedPick(a, b, true);
function resolveTrackedPick(localPick, serverPick, ready) {
  const r = ihResolveTrackedPickCore(localPick, serverPick, ready);
  return typeof window !== "undefined" && window.ihOnePick ? window.ihOnePick.newer(r, localPick, serverPick) : r;
}
function ihResolveTrackedPickCore(localPick, serverPick, ready) {
  const local = ready === true ? localPick : ensureTrackedPickKeys(localPick || {});
  const server = ready === true ? serverPick : ensureTrackedPickKeys(serverPick || {});

  const lReopen = safeParseDate(local.manualReopenedAt) || 0;
  const sReopen = safeParseDate(server.manualReopenedAt) || 0;
  const lManual = Math.max(safeParseDate(local.manualSettledAt) || 0, lReopen);
  const sManual = Math.max(safeParseDate(server.manualSettledAt) || 0, sReopen);
   
  if (lManual || sManual) {
    if (lManual > sManual) return local;
    if (sManual > lManual) return server;
     
    if (lManual > 0 && lManual === sManual) {
      if (lReopen === lManual && local.resultStatus === "pending" && sReopen !== sManual) return local;
      if (sReopen === sManual && server.resultStatus === "pending" && lReopen !== lManual) return server;
    }
  }
   
  const getWeight = (p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()) ? 1 : 0;
  const lW = getWeight(local);
  const sW = getWeight(server);
  if (lW > sW) return local;
  if (sW > lW) return server;
   

  if (lW && sW) {
    const lB = String(local.settlementSource || "").toLowerCase() === "auto-backfill";
    const sB = String(server.settlementSource || "").toLowerCase() === "auto-backfill";
    if (lB && !sB) return server;
    if (sB && !lB) return local;
  }
  if (local.actualScore && !server.actualScore) return local;
  if (server.actualScore && !local.actualScore) return server;
   
  if (lW && sW && String(local.resultStatus).toLowerCase() === String(server.resultStatus).toLowerCase()) {
    const _sl = (v) => /^\d+(?:\.\d+)?\s*[-–:]\s*\d+(?:\.\d+)?$/.test(String(v == null ? "" : v).trim());
    if (_sl(local.actualScore) && !_sl(server.actualScore)) return local;
    if (_sl(server.actualScore) && !_sl(local.actualScore)) return server;
  }
  const lSettled = safeParseDate(local.settledAt);
  const sSettled = safeParseDate(server.settledAt);
   
  if (lSettled || sSettled) {
    if (sSettled > lSettled) return server;
    if (lSettled > sSettled) return local;
  }
  const lApi = String(local.settlementSource || "").toLowerCase() === "api";
  const sApi = String(server.settlementSource || "").toLowerCase() === "api";
  if (sApi && !lApi) return server;
  if (lApi && !sApi) return local;
  return local;
}
 
function collectTrackedPickKeys(pick, extra) {
  const keys = [];
   
  const add = (s) => {
    if (s) keys.push(String(s));
  };
  add(extra);
   
  if (pick) {
    add(typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
    add(typeof makeTrackerActiveMergeKey === "function" ? makeTrackerActiveMergeKey(pick) : "");
    add(pick.signature);
    add(pick.pickId);
  }
  return [...new Set(keys)];
}
 
function findTrackedPickBySignature(signature) {
  const want = String(signature || "");
  if (!want) return null;
   
  const pools = [
    AppState?.tracker?.state?.activePicks,
    AppState?.tracker?.state?.archivedPicks,
    typeof g_trackerState !== "undefined" ? g_trackerState.activePicks : null,
    typeof g_trackerState !== "undefined" ? g_trackerState.archivedPicks : null];
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    const hit = arr.find((p) => collectTrackedPickKeys(p).includes(want));
    if (hit) return hit;
  }
  return null;
}

 
 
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
 
function mergeTrackerStates(localState, serverState) {
  const local = localState || {};
  const server = serverState || {};
  const localTs = safeParseDate(local.updatedAt);
  const serverTs = safeParseDate(server.updatedAt);
  const useServerStats = serverTs > localTs;
   
  const mergedDeleted = [
    ...new Set([
      ...(Array.isArray(local.deletedSignatures) ? local.deletedSignatures : []),
      ...(Array.isArray(server.deletedSignatures) ? server.deletedSignatures : []),
      ...(Array.isArray(g_trackerState?.deletedSignatures) ? g_trackerState.deletedSignatures : []),
      ...(g_deletedSigLock ? [...g_deletedSigLock] : [])].filter(Boolean))];
   
  return {
     
    vId: Math.max(local.vId || 1, server.vId || 1) + 1,
     
    sId: server.sId || local.sId,
     
    activePicks: mergeTrackerActivePicks(
      local.activePicks,
      server.activePicks,
      [...(Array.isArray(local.archivedPicks) ? local.archivedPicks : []), ...(Array.isArray(server.archivedPicks) ? server.archivedPicks : [])],
      mergedDeleted,
    ),
     
    archivedPicks: mergeTrackerArchivedPicks(
      local.archivedPicks,
      server.archivedPicks,
      mergedDeleted,
    ),
     
    deletedSignatures: mergedDeleted,
     
    stats: useServerStats ? server.stats || local.stats : local.stats || server.stats,
     
    updatedAt: new Date().toISOString(),
     
    pickVarianceByMarket: (function () {
      const merged = {};
      const sources = [local.pickVarianceByMarket, server.pickVarianceByMarket];
       
      sources.forEach((source) => {
        if (!source || typeof source !== "object") return;
         
        Object.entries(source).forEach(([market, rows]) => {
          if (!Array.isArray(rows)) return;
          const current = Array.isArray(merged[market]) ? merged[market] : [];
          merged[market] = current.concat(rows.filter((row) => row && ihStrictFinite(row.error) && ihStrictFinite(row.ts)));
        });
      });
       
      Object.keys(merged).forEach((market) => {
        const unique = new Map();
         
        merged[market].forEach((row) => {
          const key = String(row.pickId || "") + "|" + String(row.ts) + "|" + String(row.error);
          unique.set(key, row);
        });
        merged[market] = [...unique.values()].sort((a, b) => Number(a.ts) - Number(b.ts)).slice(-200);
      });
      return merged;
    })(),
  };
}
