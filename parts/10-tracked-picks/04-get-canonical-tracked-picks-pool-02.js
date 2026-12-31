/* PART of index.html. */
function ihTrackerRecord(items) {
  const base = { settled: 0, wins: 0, losses: 0, pushes: 0, voids: 0, winPct: NaN, netWins: 0 };
   
  (Array.isArray(items) ? items : []).forEach((pick) => {
    const s = ihTrackerPickOutcome(pick);
if (!s && TableView.isVoid(pick)) { base.voids++; return; }
if (!s) return;
/* Design: a bet that was given back is no result; it is counted apart, as in every engine */
    if (TableView.isVoid(pick)) { base.voids++; return; }
    base.settled++;
     
    if (s === "win") base.wins++;
    else if (s === "loss") base.losses++;
    else base.pushes++;
  });
  const decisive = base.wins + base.losses;
  base.winPct = decisive > 0 ? (base.wins / decisive) * 100 : NaN;
  base.netWins = Number((base.wins - base.losses).toFixed(2));
  return base;
}
 
let g_trackerDerivedState = defaultTrackerDerivedState();
let g_ihDerivedStale = false;
 
function makeDerivedBucket(label = "") {
   
  const bucket = {
    label,
    picks: 0,
    pending: 0,
    settled: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    voids: 0,
    decisive: 0,
    netWins: 0,
    rawWinRate: null,
    stabilizedWinRate: null,
    reliabilityScore: 0,
    reliabilityTier: "none",
    signalStrength: null,
    signalDirection: "neutral",
    isActionable: false,
    winRate: null,
  };
  Object.defineProperty(bucket, "_eventOutcomeMap", { value: new Map(), writable: true, configurable: true, enumerable: false });
  return bucket;
}
