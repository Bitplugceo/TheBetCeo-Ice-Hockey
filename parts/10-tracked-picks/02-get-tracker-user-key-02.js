/* PART of index.html. */
function getTrackerStateLocalScore(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
  const all = [...active, ...archived];
   
  const pendingActive = active.filter(
    (p) => String(p?.resultStatus || "pending").toLowerCase() === "pending",
  ).length;
   
  const settledCount = all.filter(
    (p) => String(p?.resultStatus || "pending").toLowerCase() !== "pending",
  ).length;
  const wins = all.filter((p) => String(p?.resultStatus || "").toLowerCase() === "win").length;
  const losses = all.filter((p) => String(p?.resultStatus || "").toLowerCase() === "loss").length;
  const pushes = all.filter((p) => String(p?.resultStatus || "").toLowerCase() === "push").length;
  const activeCount = active.length;
  const archivedCount = archived.length;
  const totalCount = activeCount + archivedCount;
  const updatedAtMs = Date.parse(state?.updatedAt || "") || 0;
   
  return {
    hasPicks: totalCount > 0 ? 1 : 0,
    pendingActive,
    totalCount,
    settledCount,
    wins,
    losses,
    pushes,
    activeCount,
    archivedCount,
    updatedAtMs,
  };
}
 
 
function isBetterTrackerStateCandidate(nextState, bestState) {
  if (!nextState) return false;
  if (!bestState) return true;
  const next = getTrackerStateLocalScore(nextState);
  const best = getTrackerStateLocalScore(bestState);
  if (next.hasPicks !== best.hasPicks) return next.hasPicks > best.hasPicks;
  if (next.settledCount !== best.settledCount) return next.settledCount > best.settledCount;
  if (next.totalCount !== best.totalCount) return next.totalCount > best.totalCount;
  if (next.updatedAtMs !== best.updatedAtMs) return next.updatedAtMs > best.updatedAtMs;
  if (next.wins !== best.wins) return next.wins > best.wins;
  if (next.losses !== best.losses) return next.losses > best.losses;
  if (next.pushes !== best.pushes) return next.pushes > best.pushes;
  if (next.activeCount !== best.activeCount) return next.activeCount > best.activeCount;
  if (next.archivedCount !== best.archivedCount) return next.archivedCount > best.archivedCount;
  if (next.pendingActive !== best.pendingActive) return next.pendingActive < best.pendingActive;
  return false;
}

 
 
function unionDeletedSignaturesAcrossCandidates(candidates = []) {
  const out = new Set();
   
  candidates.forEach((c) => {
     
    if (c && Array.isArray(c.deletedSignatures)) {
       
      c.deletedSignatures.forEach((s) => {
        if (s) out.add(String(s));
      });
    }
  });
  if (g_deletedSigLock) g_deletedSigLock.forEach((s) => out.add(String(s)));
  return [...out];
}
 
function stripDeletedFromCandidate(candidate, deletedUnion) {
  if (!candidate || !deletedUnion || !deletedUnion.length) return candidate;
   
  const isGone = (p) => {
     
    try {
      return isPickDeleted(p, deletedUnion);
    } catch (_e) {
      return false;
    }
  };
   
  if (Array.isArray(candidate.activePicks)) {
    candidate.activePicks = candidate.activePicks.filter((p) => !isGone(p));
  }
   
  if (Array.isArray(candidate.archivedPicks)) {
    candidate.archivedPicks = candidate.archivedPicks.filter((p) => !isGone(p));
  }
   
  candidate.deletedSignatures = [
    ...new Set([...(Array.isArray(candidate.deletedSignatures) ? candidate.deletedSignatures : []), ...deletedUnion])];
  return candidate;
}
