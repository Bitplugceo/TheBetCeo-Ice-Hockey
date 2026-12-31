/* PART of index.html. Inside installIHAutonomousLearner, piece 1 of 16. */
 
(function installIHAutonomousLearner() {
  "use strict";
  if (window.__ihAutonomousLearnerInstalled) return;
  window.__ihAutonomousLearnerInstalled = true;

   
  let IH_AL_HARDCODED_DEFAULTS = {
    thresholdMultipliers: {},
    projectionModels: {}
  };
  const IH_AL_DB_NAME = "IH_AUTONOMOUS_LEARNER_DB_V1";
  /* no number = the one the phone already has; it goes up only to make a missing list */
let IH_AL_DB_VERSION;
function ihALStores(db) {
if (!db.objectStoreNames.contains("batches")) {
const store = db.createObjectStore("batches", {
keyPath: "id"
});
store.createIndex("eventId", "eventId", {
unique: false
});
store.createIndex("capturedAtMs", "capturedAtMs", {
unique: false
});
}
if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", {
keyPath: "key"
});
}
  const IH_AL_SCHEMA_VERSION = 1;
  const IH_AL_MAX_VISIBLE_ROWS = 40;
  const IH_AL_MAX_CHANGE_LOG = 300;
  const IH_AL_MIN_NEW_SETTLED = 12;
  const IH_AL_MIN_THRESHOLD_EVENTS = 120;  
  const IH_AL_THRESHOLD_MULT_MIN = 0.80;
  const IH_AL_THRESHOLD_MULT_MAX = 1.20;
  const IH_AL_MARKETS = new Set([
    "ft", "p1", "team_a", "team_b", "winner", "handicap",
    "q1"
  ]);
  const IH_AL_TOTAL_MARKETS = new Set(["ft", "p1", "q1"]);
  const IH_AL_TEAM_MARKETS = new Set(["team_a", "team_b"]);
  let ihALDB = null;
  let ihALInitPromise = null;
  let ihALPendingWrites = [];
  let ihALLastTrainingTimer = null;
  let ihALTrainingBusy = false;
  let ihALTrainingRerunRequested = false, ihALTrainingRerunForce = false, ihALTrainingNextForce = false;
  let ihALRunCounter = 0;
  let ihALWriteChain = Promise.resolve(); let ihALPutQueue = [], ihALPutScheduled = false;
  let ihALFallbackBatchWriteTimer = null;
  let ihALFallbackBatchWriteQueue = new Map();
  let ihALFallbackBatchWriteResolvers = [];
  let ihALMarketRowsCache = null;
  let ihALTrainingRowsCache = new Map();
  let ihALThresholdEventsCache = new Map();
  let ihALInsightsCache = null;
  let ihALSizeEstimateDirty = true;
  let ihALApproxBytesById = new Map();

  const g_ihAL = {
    schemaVersion: IH_AL_SCHEMA_VERSION,
    mode: "GUARD",
    dbStatus: "opening",
    fallbackWarning: "",
    thresholdMultipliers: Object.assign({}, IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}),
    models: Object.assign({}, IH_AL_HARDCODED_DEFAULTS.projectionModels || {}),
    changes: [],
    canaries: [],
    lastTrainingAt: null,
    lastTrainingBatchCount: 0,
    lastTrainingSettledKeys: 0,
    lastTrainingSummary: {},
    lastNotice: "Booting autonomous ledger",
    batches: [],
    storageBytesEstimate: 0,
    legacyTrackerImported: 0,
    legacyShadowImported: 0,
    legacyMigrationStatus: "NOT STARTED",
    legacyTrackerScanned: false,
    legacyShadowScanned: false
  };

  function ihALNowIso() { return new Date().toISOString(); }
  function ihALYieldToBrowser() {
     
