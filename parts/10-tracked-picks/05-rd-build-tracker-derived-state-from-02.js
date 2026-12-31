/* PART of index.html. */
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
 
