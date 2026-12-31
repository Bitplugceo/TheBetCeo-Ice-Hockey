/* PART of index.html. */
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
      ortg5: [],
      drtg5: [],
      pace5: [],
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
      ortg5: [],
      drtg5: [],
      pace5: [],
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
 
