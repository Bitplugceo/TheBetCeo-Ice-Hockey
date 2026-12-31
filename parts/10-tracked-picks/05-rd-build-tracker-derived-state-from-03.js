/* PART of index.html. */
function _ihRdBuildTrackerDerivedStateFromPicks(inputPicks = []) {
  /* Design: a void bet was given back, it is no settled pick */
  const all = Array.isArray(inputPicks) ? inputPicks.filter((p) => !TableView.isVoid(p)).map((p) => ensureTrackedPickKeys(p)) : [];
  const priorPicks = all.filter((p) => ["win", "loss"].includes(ihTrackerPickOutcome(p)));
  const priorWins = priorPicks.filter((p) => ihTrackerPickOutcome(p) === "win").length;
   
   
  const empiricalPrior = priorPicks.length >= 30
    ? Math.min(60, Math.max(40, (priorWins / priorPicks.length) * 100))
    : 50;
  const profileMap = new Map();
  const environmentMap = new Map();
  const marketSideMap = new Map();
  const teamMap = new Map();
  const matchupMap = new Map();
   
  all.forEach((pick) => {
    const profileKey = pick.memoryProfileKey || buildFallbackProfileKey(pick);
    const environmentKey = pick.environmentKey || buildFallbackEnvironmentKey(pick);
     
    const marketSideKey = [
      pick.league || "unknown",
      pick.marketKey || "other",
      pick.side || "unknown"].join("|");
    upsertDerivedBucket(profileMap, profileKey, profileKey, pick);
    upsertDerivedBucket(environmentMap, environmentKey, environmentKey, pick);
    upsertDerivedBucket(marketSideMap, marketSideKey, marketSideKey, pick);
    const marketKey = String(pick.marketKey || "");
     
    if (["ft", "h1"].includes(marketKey)) {
       
      if (pick.homeTeamKey) {
        const homeBucketKey = `${pick.league || "unknown"}:${pick.homeTeamKey}`;
        upsertDerivedBucket(teamMap, homeBucketKey, pick.homeTeam || pick.homeTeamKey, pick);
      }
       
      if (pick.awayTeamKey && pick.awayTeamKey !== pick.homeTeamKey) {
        const awayBucketKey = `${pick.league || "unknown"}:${pick.awayTeamKey}`;
        upsertDerivedBucket(teamMap, awayBucketKey, pick.awayTeam || pick.awayTeamKey, pick);
      }
     
    }   else if (marketKey === "team_a" || marketKey === "h1_team_a") {
       
      if (pick.homeTeamKey) {
        const homeBucketKey = `${pick.league || "unknown"}:${pick.homeTeamKey}`;
        upsertDerivedBucket(teamMap, homeBucketKey, pick.homeTeam || pick.homeTeamKey, pick);
      }
     
    }   else if (marketKey === "team_b" || marketKey === "h1_team_b") {
       
      if (pick.awayTeamKey) {
        const awayBucketKey = `${pick.league || "unknown"}:${pick.awayTeamKey}`;
        upsertDerivedBucket(teamMap, awayBucketKey, pick.awayTeam || pick.awayTeamKey, pick);
      }
    }
     
    if (pick.matchupKey) {
      const matchupBucketKey = `${pick.league || "unknown"}:${pick.matchupKey}`;
       
      upsertDerivedBucket(
        matchupMap,
        matchupBucketKey,
        `${pick.homeTeam || "NaN"} vs ${pick.awayTeam || "NaN"}`,
        pick,
      );
    }
  });
  const profiles = derivedMapToObject(profileMap, empiricalPrior);
  const environments = derivedMapToObject(environmentMap, empiricalPrior);
  const marketSides = derivedMapToObject(marketSideMap, empiricalPrior);
  const teams = derivedMapToObject(teamMap, empiricalPrior);
  const matchups = derivedMapToObject(matchupMap, empiricalPrior);
   
  return {
    totalPicks: all.length,
    settledPicks: all.filter((p) => !!ihTrackerPickOutcome(p) && !(typeof TableView !== "undefined" && TableView.isVoid(p))).length,
    profiles,
    environments,
    marketSides,
    teams,
    matchups,
    signalBoards: {
      profiles: collectDerivedSignals(profiles, 12),
      environments: collectDerivedSignals(environments, 12),
      marketSides: collectDerivedSignals(marketSides, 12),
      teams: collectDerivedSignals(teams, 12),
      matchups: collectDerivedSignals(matchups, 12),
    },
    computedAt: new Date().toISOString(),
  };
}
 
function buildTrackerDerivedState() {
  return buildTrackerDerivedStateFromPicks(getLearningTrackedPicks());
}
 
