/* PART of index.html. */
 
let g_fetchAuditIssues = [];

 
 
let g_engineAlertNeedsReview = false;
 
let g_engineAlertLastLine = "";

 
 
const AppState = {
   
  debug: {
    get engineLog() {
      return g_engineDebugLog;
    },
    set engineLog(v) {
      g_engineDebugLog = v;
    },
    get trackerLog() {
      return g_trackerDebugLog;
    },
    set trackerLog(v) {
      g_trackerDebugLog = v;
    },
  },
   
  selection: {
     
    get teamAId() {
      return selectedTeamIds.A;
    },
     
    set teamAId(v) {
      selectedTeamIds.A = v;
    },
     
    get teamBId() {
      return selectedTeamIds.B;
    },
     
    set teamBId(v) {
      selectedTeamIds.B = v;
    },
     
    get lastFetchedA() {
      return g_lastFetchedTeams.A;
    },
     
    set lastFetchedA(v) {
      g_lastFetchedTeams.A = v;
    },
     
    get lastFetchedB() {
      return g_lastFetchedTeams.B;
    },
     
    set lastFetchedB(v) {
      g_lastFetchedTeams.B = v;
    },
     
    get activeDrop() {
      return activeDropTeam;
    },
     
    set activeDrop(v) {
      activeDropTeam = v;
    },
  },
   
  fetchMeta: {
    get A() {
      return g_fetchMeta.A;
    },
    set A(v) {
      g_fetchMeta.A = v;
    },
    get B() {
      return g_fetchMeta.B;
    },
    set B(v) {
      g_fetchMeta.B = v;
    },
  },
   
