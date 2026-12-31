/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
    items.forEach((item) => {
      const key = String(keyFn(item) || "other");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
     
    return [...map.entries()]
      .map(([key, bucketItems]) => {
        const rec = buildRecord(bucketItems);
        return { key, label: labelFn(key), ...rec };
      })
      .filter((row) => row.settled >= minSettled);
  }
   
  function statusFromTeamRow(row) {
    if (!row || Number(row.wins || 0) + Number(row.losses || 0) < 2) return "Building"; /* a push decides nothing */
    if (Number((row.winPct != null ? row.winPct : row.winRate) || 0) >= 70) return "Strong";
    if (Number((row.winPct != null ? row.winPct : row.winRate) || 0) <= 50) return "Watch";
    return "Steady";
  }
   
  function getReviewStatusClass(status) {
    const key = String(status || "").toLowerCase();
    if (key.includes("confirmed")) return "confirmed";
    if (key.includes("candidate")) return "candidate";
    return "watching";
  }
   
  function makeReviewItem(area, decision, status, review, action) {
    return { area, decision, status, review, action };
  }
   
  const won = (row) => Number.isFinite(row.winPct) ? row.winPct : -1; /* only ties: at the end, and not judged */
  const marketRows = buildGroupedRows(
    learningPicks,
    (pick) => pick.marketKey || "other",
    (key) => marketLabel(key),
    1,
  ).sort((a, b) => won(b) - won(a) || b.settled - a.settled);
   
  const leagueRows = buildGroupedRows(
    learningPicks,
    (pick) => pick.league || "unknown",
    (key) => String(key || "unknown").toUpperCase(),
    1,
  )
    .filter((row) => row.key !== "unknown")
    .sort((a, b) => won(b) - won(a) || b.settled - a.settled);
   
   
  const confidenceRows = buildGroupedRows(
    learningPicks,
    (pick) => ihNormalizeGradeLabel(pick.confidenceGrade || pick.confidence || "") || "NaN",
    (key) => (key === "—" || key === "NaN" ? "Unrated" : `Grade ${key}`),
    1,
  ).sort((a, b) => getConfidenceRank(b.key) - getConfidenceRank(a.key) || b.settled - a.settled);
   
  const edgeRows = buildGroupedRows(
    learningPicks,
    (pick) => pick.edgeBucket || "unknown",
    (key) => getTrackedPickEdgeBucketLabel(key),
    1,
  ).sort(
    (a, b) => getEdgeBucketSortRank(a.key) - getEdgeBucketSortRank(b.key) || b.settled - a.settled,
  );
   
  const trackerImpactRows = buildGroupedRows(
    learningPicks,
    (pick) => getTrackerImpactKeyFromPickLike(pick),
    key => getTrackerImpactLabel(key), 1).sort((a, b) => b.settled - a.settled || won(b) - won(a));
   
  const lineMoveRows = buildGroupedRows(
    learningPicks.filter((pick) => getTrackedPickLineMoveProxy(pick).state !== "unknown"),
    (pick) => getTrackedPickLineMoveProxy(pick).state,
    (key) =>
      key === "favorable"
        ? "Favorable latest-line move"
        : key === "unfavorable"
          ? "Unfavorable latest-line move"
          : "Flat latest-line move",
    1,
  ).sort((a, b) => {
    const rank = { favorable: 0, flat: 1, unfavorable: 2 };
    return (rank[a.key] ?? 9) - (rank[b.key] ?? 9) || b.settled - a.settled;
});
const clvPicks = learningPicks.filter(
    (p) => p.closingLine !== null && p.closingLine !== undefined && ihStrictFinite(p.closingLine) && ihStrictFinite(p.clv));
