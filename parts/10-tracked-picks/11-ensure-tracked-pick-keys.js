/* PART of index.html. */

 
 
 
 
function ensureTrackedPickKeys(pick = {}) {
  const _wasSaved = !!(pick && (pick.createdAt || pick.correctedAt || pick.paid !== undefined || pick.price !== undefined || pick.shadowPrice !== undefined));
  const next = { ...pick };
  (ensureTrackedPickKeys.done || (ensureTrackedPickKeys.done = new WeakSet())).add(next);
  next.homeTeam = !next.homeTeam || next.homeTeam === "—" || next.homeTeam === "–" || next.homeTeam === "-" ? "NaN" : next.homeTeam;
  next.awayTeam = !next.awayTeam || next.awayTeam === "—" || next.awayTeam === "–" || next.awayTeam === "-" ? "NaN" : next.awayTeam;
  next.homeTeamKey = next.homeTeam && next.homeTeam !== "—" ? normalizeTeamName(next.homeTeam) : next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeam && next.awayTeam !== "—" ? normalizeTeamName(next.awayTeam) : next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = !next.marketName || next.marketName === "—" || next.marketName === "–" || next.marketName === "-" ? "NaN" : next.marketName;
  next.side = next.side || "";
  const _edgeUnit = String(next.edgePctUnit || "percent").toLowerCase();
  next.edgePctUnit = ["fraction", "percent", "percentage_points"].includes(_edgeUnit) ? _edgeUnit : "percent";
   
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  next.confidence = ihNormalizeGradeLabel(next.confidence || next.confidenceGrade || "");
   
  next.confidenceGrade = ihNormalizeGradeLabel(
    next.confidenceGrade || next.confidence || next?.diagnostics?.confidenceGrade || "",
  );
   
  next.originalConfidenceGrade = ihNormalizeGradeLabel(
    next.originalConfidenceGrade || next.confidenceGrade || "",
  );
   
  next.projection = ihStrictFinite(next.projection)
    ? Number(next.projection)
    : ihStrictFinite(next.proj)
      ? Number(next.proj)
      : null;
   
  next.lineAtPick = ihStrictFinite(next.lineAtPick)
    ? Number(next.lineAtPick)
    : ihStrictFinite(next.line)
      ? Number(next.line)
      : null;
   
  delete next.closingLine; delete next.clv; /* deleted 1 Jan 2027 */
  next.edge = ihStrictFinite(next.edge) ? Number(next.edge) : null;
   
  next.edgePct =
    next.edgePct !== null && next.edgePct !== undefined && ihStrictFinite(next.edgePct)
      ? Math.abs(Number(next.edgePct))
      : ihStrictFinite(next.edge) && ihStrictFinite(next.lineAtPick) && Number(next.lineAtPick)
        ? Math.abs((Number(next.edge) / Number(next.lineAtPick)) * 100)
        : null;

   
   
   
  next.trackerSoftInfluence =
    next.trackerSoftInfluence || next?.diagnostics?.trackerSoftInfluence || null;
  next.trackerFeedback = next.trackerFeedback || next?.diagnostics?.trackerFeedback || null;
  next.lockRestricted = !!next.lockRestricted;
   
  next.trackerImpactKey =
    next.trackerImpactKey ||
    next?.diagnostics?.trackerImpactKey ||
    getTrackerImpactKeyFromPickLike(next);
   
  next.trackerImpactLabel =
    next.trackerImpactLabel ||
    next?.diagnostics?.trackerImpactLabel ||
    getTrackerImpactLabel(next.trackerImpactKey);
  next.resultStatus = String(next.resultStatus || "pending").toLowerCase();
   
  if (["win", "loss", "push"].includes(next.resultStatus) && !next.settledAt) {
     
    next.settledAt = next.manualSettledAt || next.eventDate || next.createdAt || "1970-01-01T00:00:00.000Z";
  }
  next.modelVersion = normalizeModelVersion(next.modelVersion || (String(next.inputSource || "") === "ih-poisson-v1" ? "ih-poisson-v1" : ""));
  next.createdAt = next.createdAt || new Date().toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  next.pickId = next.pickId || next.signature;
  /* LOCKED #53 saved-prediction correction: a saved tracked pick is re-evaluated on the
     percentage edge, price fields removed, correction date marked; settlement stands. */
  if (_wasSaved && typeof window !== "undefined" && window.IHRegradeSaved) {
    const r = window.IHRegradeSaved.regrade(next);
    r.signature = next.signature; r.pickId = next.pickId;
    return r;
  }
  return next;
}

 
 
