/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
const clvPositive = clvPicks.filter(p => Number(p.clv) > 0);
  const clvNeutral = clvPicks.filter(p => Number(p.clv) === 0);
  const clvNegative = clvPicks.filter(p => Number(p.clv) < 0);
  const clvPositiveRecord = buildRecord(clvPositive);
  const clvNeutralRecord = buildRecord(clvNeutral);
  const clvNegativeRecord = buildRecord(clvNegative);
  
  const hasCLVData = clvPicks.length > 0;
  const bestPickShadow = buildBestPickOnlyShadowExperiment(learningPicks);
   
   
   
   
  const teamRows = Object.entries(derived?.teams || {})
    .map(([key, bucket]) => ({ key, ...bucket }))
    .filter((row) => Number(row.settled || 0) >= 1)
    .sort((a, b) => {
      const settledDiff = Number(b.settled || 0) - Number(a.settled || 0);
      if (settledDiff !== 0) return settledDiff;
      return Number(b.winRate || -1) - Number(a.winRate || -1);
    });
  const lockSettled = learningPicks.filter((p) => ihOnePick.locked(p));
  const lockRecord = buildRecord(lockSettled);
  const allTimePool = getCanonicalTrackedPicksPool();
  const allTimeRecord = buildRecord(allTimePool);
  const allTimePushes = allTimeRecord.pushes;
  const judgedRows = marketRows.filter((row) => won(row) >= 0); /* only ties: not judged */
  const weakMarket = [...judgedRows].reverse().find((row) => row.settled >= 4) || null;
  /* the rows with only ties stand at the end: they are taken only when there is no other */
  const bestMarket = marketRows.find((row) => row.settled >= 4) || null;
  const bestLeague = leagueRows.find((row) => row.settled >= 4 && won(row) >= 0) || null;
  const checkpointStatus = settled >= trackerMin ? "Review ready" : "Building";
  const checkpointLeft = Math.max(0, trackerMin - settled);
   
  const reviewVersionSub = useFallbackReport
    ? "Fallback: all tracked picks"
    : priorVersions.length
      ? `${priorVersions.length + 1} tracked versions`
      : "Current version only";
   
  const reviewRows = [];
   
  if (settled >= trackerMin) {
     
    if (bestMarket && won(bestMarket) >= 0 && bestMarket.settled >= 4 && bestMarket.winPct >= 70) {
       
      reviewRows.push(
        makeReviewItem(
          "Best market",
          "KEEP",
          bestMarket.wins + bestMarket.losses >= 30 ? "Confirmed strength" : "Candidate strength",
          `${bestMarket.label} is leading at ${formatPct(bestMarket.winPct)} with ${bestMarket.wins} wins and ${bestMarket.losses} losses.`, bestMarket.wins + bestMarket.losses >= 30 ? "Keep this market logic as it is. Do not weaken it from one bad day." : "Candidate only: the sample is small, so keep collecting before treating this as confirmed."));
}
if (weakMarket && weakMarket.settled >= 4 && weakMarket.winPct <= 45) {
       
      reviewRows.push(
        makeReviewItem(
          "Weak market",
          "REVIEW",
          weakMarket.settled >= 6 ? "Candidate review" : "Watching",
          `${weakMarket.label} is the weakest market so far at ${formatPct(weakMarket.winPct)} with ${weakMarket.losses} losses.`,
          "Do not edit yet from this checkpoint alone. Keep it on review and only change if it repeats.",
        ),
      );
    }
     
    if (lockRecord.settled >= 5) {
      let decision = "NO CHANGE";
      let status = "Watching";
       
      let action =
        "Lock performance is acceptable. Keep monitoring instead of forcing a lock edit now.";
       
      if (lockRecord.winPct <= 50) {
        decision = "REVIEW";
        status = "Candidate review";
        action = "Lock performance is weak. Watch the next checkpoint before touching lock logic.";
      }   else if (lockRecord.winPct >= 65) {
        decision = "KEEP";
status = lockRecord.wins + lockRecord.losses >= 30 ? "Confirmed strength" : "Candidate strength";
action = lockRecord.wins + lockRecord.losses >= 30 ? "Lock performance is healthy. Keep the current lock behavior unless a later checkpoint says otherwise." : "Candidate only: the lock sample is small, so keep collecting before treating this as confirmed.";
      }
       
      reviewRows.push(
        makeReviewItem(
          "Lock icon",
          decision,
          status,
          `Locks are ${lockRecord.wins} wins, ${lockRecord.losses} losses, ${lockRecord.pushes} pushes for ${formatPct(lockRecord.winPct)} win rate.`,
          action,
        ),
      );
    }
    const eligibleTeams = [...teamRows].filter((row) => Number(row.settled || 0) >= 2);
     
