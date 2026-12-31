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


 
 
 
 
 
 

 
 
