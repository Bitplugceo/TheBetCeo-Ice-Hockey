/* PART of index.html. */
 
 
function finalizeDerivedBucket(bucket, empiricalPrior = 50) {
  let wins = Number(bucket.wins || 0);
  let losses = Number(bucket.losses || 0);
   
  if (bucket._eventOutcomeMap instanceof Map && bucket._eventOutcomeMap.size) {
    wins = 0; losses = 0;
    let eventPushes = 0, eventSettled = 0;
     
    bucket._eventOutcomeMap.forEach((observation) => {
      const eventDecisive = Number(observation.wins || 0) + Number(observation.losses || 0);
       
      if (eventDecisive > 0) {
        wins += Number(observation.wins || 0) / eventDecisive;
        losses += Number(observation.losses || 0) / eventDecisive;
        eventSettled++;
      }   else if (Number(observation.pushes || 0) > 0) {
        eventPushes++;
        eventSettled++;
      }
    });
    bucket.wins = wins;
    bucket.losses = losses;
    bucket.pushes = eventPushes;
    bucket.settled = eventSettled;
    delete bucket._eventOutcomeMap;
  }
  const decisive = wins + losses;
  const rawWinRate = decisive ? Number(((wins / decisive) * 100).toFixed(2)) : null;
  const _empiricalPrior = ihStrictFinite(empiricalPrior) ? Math.min(60, Math.max(40, Number(empiricalPrior))) : 50;
  const stabilizedWinRate = getStabilizedBucketWinRate(wins, losses, 12, _empiricalPrior);
  const reliabilityScore = getBucketReliabilityScore(decisive);
  const reliabilityTier = getBucketReliabilityTier(reliabilityScore);
   
  const signalStrength = getBucketSignalStrength(wins, decisive);
  const signalDirection = getBucketSignalDirection(signalStrength);
  const isActionable = getBucketActionability(decisive, signalStrength);
  bucket.decisive = decisive;
  bucket.netWins = wins - losses;
  bucket.rawWinRate = rawWinRate;
  bucket.stabilizedWinRate = stabilizedWinRate;
  bucket.reliabilityScore = reliabilityScore;
  bucket.reliabilityTier = reliabilityTier;
  bucket.signalStrength = signalStrength;
  bucket.signalDirection = signalDirection;
  bucket.isActionable = isActionable;
   
  bucket.winRate = rawWinRate;
  return bucket;
}
 
function collectDerivedSignals(bucketObject = {}, topN = 12) {
   
  return Object.entries(bucketObject)
    .map(([key, bucket]) => ({ key, ...bucket }))
    .filter((item) => item.isActionable)
    .sort((a, b) => {
      const aSignal = Math.abs(Number(a.signalStrength || 0));
      const bSignal = Math.abs(Number(b.signalStrength || 0));
      if (bSignal !== aSignal) return bSignal - aSignal;
      if ((b.decisive || 0) !== (a.decisive || 0)) return (b.decisive || 0) - (a.decisive || 0);
      return String(a.key).localeCompare(String(b.key));
    })
    .slice(0, topN);
}
 
function applyResultToDerivedBucket(bucket, pick) {

  const status = (typeof TableView !== "undefined" && TableView.isVoid(pick)) ? "void" : ihTrackerPickOutcome(pick) || String(pick?.resultStatus || "pending").toLowerCase();
  bucket.picks++;
  if (!(bucket._eventOutcomeMap instanceof Map)) Object.defineProperty(bucket, "_eventOutcomeMap", { value: new Map(), writable: true, configurable: true, enumerable: false });
   
const idOf = [ [ "e", pick?.eventId ], [ "e", pick?.snapshot?.fixtureMeta?.eventId ], [ "e", pick?.fixtureMeta?.eventId ], [ "f", pick?.fixtureId ], [ "g", pick?.gameId ], [ "s", pick?.sportyEventId ] ].map(([ from, v ]) => { const id = v == null ? "" : String(v).trim(); return id && (/^sr:match:/.test(id) ? "sr|" + id : from + "|" + id); }).find(Boolean);
const eventId = idOf ? normalizeLeagueKey(pick?.league || "") + "|" + idOf : "";
  const home = String(pick?.homeTeam || pick?.teamA || pick?.snapshot?.fixtureMeta?.homeTeam || "").trim().toLowerCase();
  const away = String(pick?.awayTeam || pick?.teamB || pick?.snapshot?.fixtureMeta?.awayTeam || "").trim().toLowerCase();
  const eventDate = String(pick?.eventDate || pick?.snapshot?.fixtureMeta?.eventDate || pick?.fixtureMeta?.eventDate || "").trim();
  const fallbackFixtureKey = home && away ? [normalizeLeagueKey(pick?.league || ""), [home, away].sort().join("~"), eventDate].join("|") : "";
  const uniquePick = pick?.pickId || pick?.id || (typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
  const eventKey = eventId || fallbackFixtureKey || "__independent_pick__" + String(uniquePick || bucket.picks);
  const observation = bucket._eventOutcomeMap.get(eventKey) || { picks: 0, pending: 0, wins: 0, losses: 0, pushes: 0 };
  observation.picks++;
   
  if (status === "pending") observation.pending++;
   
  else if (status === "win") observation.wins++;
  else if (status === "loss") observation.losses++;
  else if (status === "push") observation.pushes++;
  bucket._eventOutcomeMap.set(eventKey, observation);
   
  if (status === "pending") {
    bucket.pending++;
    return;
  }
  if (status === "void") return;
  bucket.settled++;
   
  if (status === "win") bucket.wins++;
  else if (status === "loss") bucket.losses++;
  else if (status === "push") bucket.pushes++;
}
 
function upsertDerivedBucket(map, key, label, pick) {
  if (!key) return;
   
  if (!map.has(key)) {
    map.set(key, makeDerivedBucket(label || key));
  }
  applyResultToDerivedBucket(map.get(key), pick);
}

 
 
function derivedMapToObject(map, empiricalPrior = 50) {
const out = Object.create(null);
   
  [...map.entries()]
    .sort((a, b) => {
      const A = a[1];
      const B = b[1];
      if ((B.settled || 0) !== (A.settled || 0)) return (B.settled || 0) - (A.settled || 0);
      if ((B.wins || 0) !== (A.wins || 0)) return (B.wins || 0) - (A.wins || 0);
      if ((A.losses || 0) !== (B.losses || 0)) return (A.losses || 0) - (B.losses || 0);
      return String(a[0]).localeCompare(String(b[0]));
    })
    .forEach(([key, bucket]) => {
      out[key] = finalizeDerivedBucket({ ...bucket, _eventOutcomeMap: bucket._eventOutcomeMap }, empiricalPrior);
    });
  return out;
}

 
 
function buildFallbackProfileKey(pick) {
   
  return [
    pick.league || "unknown",
    pick.marketKey || "other",
    pick.side || "unknown",
    pick.edgeBucket || "unknown",
    pick.lineBucket || "unknown",
    pick.sampleTier || "unknown",
    pick.projectionOnly ? "projection_only" : "normal_projection",
    pick.volatilityBucket || "unknown",
    pick.injuryBucket || "unknown"].join("|");
}

 
 
 
function buildFallbackEnvironmentKey(pick) {
  return [pick.hasH2H ? "h2h" : "no_h2h"].join("|");
}

 
 
function buildTrackerDerivedStateFromPicks(inputPicks = []) {
  return _ihRdBuildTrackerDerivedStateFromPicks(inputPicks);
}
 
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
 
function buildTrackerVersionStates() {
  const byVersion = new Map();
   
  getAllTrackedPicksForReport().forEach((pick) => {
    const version = normalizeModelVersion(ihPickModelVersion(pick));
    if (!byVersion.has(version)) byVersion.set(version, []);
    byVersion.get(version).push(pick);
  });
  const out = Object.create(null);
byVersion.forEach((rows, version) => {
    out[version] = buildTrackerDerivedStateFromPicks(rows);
  });
  return out;
}

 
 
let g_lastDerivedUpdatedAt = null;

 
 
function rebuildTrackerDerivedState() {
const rows = (AppState.tracker.state?.activePicks || []).concat(AppState.tracker.state?.archivedPicks || []);
const currentUpdatedAt = (AppState.tracker.state?.updatedAt || "") + "|" + rows.length + "|" + ihTrackerHash53(rows.map(p => p ? (p.pickId || p.id || "") + ":" + (p.resultStatus || "") + ":" + (p.settledAt || "") + ":" + (p.updatedAt || "") : "").join());
if (g_lastDerivedUpdatedAt === currentUpdatedAt && AppState.tracker.derived) {
    return AppState.tracker.derived;
  }
  AppState.tracker.derived = buildTrackerDerivedState();
  g_lastDerivedUpdatedAt = currentUpdatedAt;
  return AppState.tracker.derived;
}
 
let g_trackerHydratePromise = null;
 
let g_trackerServerArchiveStripped = false;  
 
let g_trackerFollowupTimer = null;
 
let g_trackerSaveTimer = null;
