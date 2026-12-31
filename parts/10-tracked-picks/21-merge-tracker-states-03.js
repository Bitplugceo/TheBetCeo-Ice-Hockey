/* PART of index.html. */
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
