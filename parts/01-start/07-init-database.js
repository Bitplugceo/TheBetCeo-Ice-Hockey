/* PART of index.html. */
 

 
 

 
 
 
 
 
 
 
 
 
 
 

 
 
 

 
 
 

 
 
 

 
 
const _schedCache = new Map();
 
const _summaryCache = new Map();
 
const _fixtureCache = new Map();

 
 
const _teamCatalogCache = new Map();
 
let g_activeFetchController = null;

 
 
let _fixtureLoadToken = 0;

 
 
 
 
let activeDropTeam = null;
 
let selectedTeamIds = { A: null, B: null };
 
let g_teamSearchControllers = { A: null, B: null };

 
 
let g_lastFetchedTeams = { A: "", B: "" };
 
const defaultFetchMeta = () => ({
  A: {
    ft: { source: "manual", venueReliable: true },
    h1: { source: "manual", venueReliable: true },
  },
  B: {
    ft: { source: "manual", venueReliable: true },
    h1: { source: "manual", venueReliable: true },
  },
});

 
 
function defaultInjuryMeta() {
   
  return {
    scoringMult: 1,
    notes: [],
    outCount: 0,
    dtdCount: 0,
    unknownImpactCount: 0,
    hasUnknownImpact: false,
    highUncertainty: false,
    fetchFailed: false,
  };
}
 

 
 
let g_fetchMeta = defaultFetchMeta();

 
 
 


 
 

 

 
 
let g_injA = defaultInjuryMeta();
 
let g_injB = defaultInjuryMeta();

 
 
function defaultMassacreFetchContext() {
  try { window.__ihAutoH2H = null; window.__ihResolvedSeasonType = null; } catch (_rstH) {}  
   
  return {
     
    league: "",
     
    eventDate: "",
     
    A: {
      dataSource: "manual",
      inputIntegrity: null,
      overall: null,
      venue: null,
      lastGameDate: "",
      restDays: null,
      ortg10: [],
      drtg10: [],
      pace10: [],
      roster: [],
      sos: null,
    },
     
    B: {
      dataSource: "manual",
      inputIntegrity: null,
      overall: null,
      venue: null,
      lastGameDate: "",
      restDays: null,
      ortg10: [],
      drtg10: [],
      pace10: [],
      roster: [],
      sos: null,
    },
     
    h2hGames: [],
     
    refTendency: null,
  };
}
 
let g_massacreFetchContext = defaultMassacreFetchContext();

 
 
const TRACKED_PICKS_LIMIT = IH_CONFIG.limits.activePicks;
/* only settled picks count against the limit of the list; an open pick always stays */
function ihKeepActive(list) {
  let settled = 0;
  return (Array.isArray(list) ? list : []).filter((p) => !isTrackedPickSettled(p) || ++settled <= TRACKED_PICKS_LIMIT);
}
 

 
 
const TRACKER_ARCHIVED_LIMIT = 3000;
 
const TRACKER_SETTLED_VISIBLE_MS = 10 * 60 * 60 * 1000;

 
 
const TRACKER_API_URL = WORKER_BASE_URL + "/cloud-sync";

 
 
const IH_DB_NAME = "IH_ENGINE_DATA";

 
 
const IH_STORE_NAME = "trackerStore";

 
 
let _ihDbPromise = null;
 
let _ihDbHandle = null;
 
function _ihResetDb() {
   
  try {
    if (_ihDbHandle) _ihDbHandle.close();
  } catch (_c) {}
  _ihDbHandle = null;
  _ihDbPromise = null;
}
 
 

 
 
function initIHDatabase() {
  if (_ihDbPromise) return _ihDbPromise;
   
  const p = Promise.race([Promise.resolve(window.__ihNamespaceMigration), new Promise((_r, no) => setTimeout(() => no(new Error("IndexedDB move of names timeout")), 4000))]).then(() => new Promise((resolve, reject) => {
    let settled = false;
     
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("IndexedDB open timeout"));
    }, 4000);
    let request;
     
    try {
      request = indexedDB.open(IH_DB_NAME, 1);
    } catch (e) {
      clearTimeout(timer);
      settled = true;
      reject(e);
      return;
    }
     
    request.onupgradeneeded = (e) => {
       
      if (!e.target.result.objectStoreNames.contains(IH_STORE_NAME)) {
        e.target.result.createObjectStore(IH_STORE_NAME);
      }
    };
     
    request.onsuccess = () => {
      const db = request.result;
      clearTimeout(timer);
       
      if (settled) {
        try { db.close(); } catch (_c) {}
        return;
      }
      settled = true;
      db.onclose = () => { if (_ihDbHandle === db) _ihResetDb(); };
      db.onversionchange = () => { try { db.close(); } catch (_c) {} if (_ihDbHandle === db) _ihResetDb(); };
      _ihDbHandle = db;
      resolve(db);
    };
     
    request.onerror = () => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(request.error || new Error("IndexedDB open failed"));
    };
    request.onblocked = () => {};
  }));
  _ihDbPromise = p;
   
  p.catch(() => {
    if (_ihDbPromise === p) _ihDbPromise = null;
  });
  return p;
}
