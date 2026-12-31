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
 

 
 
