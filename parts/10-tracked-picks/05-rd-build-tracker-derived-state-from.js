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
 
