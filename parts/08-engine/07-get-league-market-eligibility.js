/* PART of index.html. */

 
 
 
 
 
 
 

 
 
 
 
 
 
 

 
 
 
function getLeagueMarketEligibility(league, marketKey) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
  const mk = String(marketKey || "").trim().toLowerCase();
  if (mk === "h1" || mk === "h2" || mk.startsWith("h1_") || /^q[2-4]$/.test(mk) || mk === "hq" || mk === "lq")
    return { playable: false, reason: "This is not one of the active hockey markets." };
  const periods = getLeagueRegulationPeriods(key);
  if ((mk === "p1" || mk === "q1") && periods !== 3) return { playable: false, reason: "First-period market requires verified three-period hockey format." };
  if (!getAllowedMarketsForLeague(key).has(mk)) return { playable: false, reason: "Market is not allowed for this league's verified hockey format." };
  return { playable: true, reason: "" };
}

function getAllowedMarketsForLeague(league) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
  const periods = getLeagueRegulationPeriods(key);
  /* Design (owner's order of 25 December 2026): no winner market. A winner pick saved before that day keeps its name and its result (isRetainedMarketKey), a new one is never made */
  /* LOCKED NOTE #3: chosen by the owner, see LOCKED-NOTES.md. */
  const set = new Set(["ft", "team_a", "team_b", "handicap"]);
  if (periods === 3) { set.add("p1"); set.add("q1"); }
  return set;
}


 
 
 
 
 
 

 
 
function withErrorBoundary(fn, context) {
   
  return async function (...args) {
     
    try {
      return await fn.apply(this, args);
    } catch (err) {
      const msg = err?.message || String(err);
       
      if (typeof engineDebug === "function")
        engineDebug("ERROR BOUNDARY [" + context + "]: " + msg, { stack: err?.stack });
       
      if (typeof triggerGlobalEngineAlert === "function")
        triggerGlobalEngineAlert(context + " crashed: " + msg);
      const rb = document.getElementById("runBtn");
      if (rb) rb.disabled = false;
      return null;
    }
  };
}

 
 
 
 

 
 
 
 
 
 
 

 

 
 
 
 
try {
  if (typeof filterEventsAsOf === "function") window.filterEventsAsOf = filterEventsAsOf;
} catch (_exposeErr) {}

 
 

 
 





var IH_LABEL_FORM_SEL = "input,select,textarea,button";
function ihLabelEligible(el) {
  if (!el || el.nodeType !== 1 || el.matches(IH_LABEL_FORM_SEL + ",script,style")) return false;
  if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,.team-drop,.dropdown-list,button,.last5-label-note")) return false;
  return !el.querySelector(IH_LABEL_FORM_SEL);
}
 
function ihLabelCapture() {
  const root = document.querySelector(".wrapper"); if (!root) return null;
  const map = new Map();
   
  root.querySelectorAll("*").forEach((el) => {
    if (!ihLabelEligible(el)) return;
    if (el.parentElement && map.has(el.parentElement)) return;  
    map.set(el, { html: el.innerHTML, cls: el.getAttribute("class"), style: el.getAttribute("style"), title: el.getAttribute("title"), hidden: el.hidden });
  });
  const all = new Set(root.querySelectorAll("*"));
  return { map, all };
}
