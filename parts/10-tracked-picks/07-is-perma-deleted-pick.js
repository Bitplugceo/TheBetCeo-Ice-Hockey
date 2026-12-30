/* PART of index.html. */

 
 
function ihIsPermaDeletedPick(p) {
  return !!(p && p.pickId && IH_PERMA_DELETED_PICK_IDS.has(String(p.pickId)));
}
 
let g_trackerIgnoreBackdropUntil = 0;
 
let g_trackerDeleteConfirmResolver = null;
 
let g_trackerDeleteInFlight = false;

 
 
let _lastBackgroundSync = 0;
 
const BACKGROUND_SYNC_THROTTLE_MS = 60000;

 
 
let g_refreshTrackedPicksInFlight = false;
 
let g_trackerSaveVersion = 0;
 
let g_trackerPersistedVersion = 0;
 
let g_trackerSaveInFlight = false;
 
let g_manualSettleInFlight = false;
 
let g_trackerLocalSaveChain = Promise.resolve();
 
let g_trackerFlushChain = Promise.resolve();
 
let g_trackerModalView = "picks";
 
const TRACKER_DEBUG_LIMIT = 40;
 
let g_trackerDebugLog = [];
 
const g_settlementDebugLog = new Map();

 
 
 
let g_liveGameStatus = new Map();

 
 
function isTrackerPicksView() {
  return AppState.ui.modalView === "picks";
}
 
function isTrackerReportView() {
  return AppState.ui.modalView === "report";
}
 
function isTrackerDebugView() {
  return AppState.ui.modalView === "debug";
}
 
function isTrackerConfigsView() {
  return AppState.ui.modalView === "configs";
}
