/* PART of index.html. */
function isVenueSplitLast5Field(id) {
  return /Home$|Away$/.test(String(id || ""));
}
 

 
 



 
 

 
 
const LAST5_MAX_GAMES = 5;
 

 
 
function describeLast5Field(id) {
  const m = /^([ab])(FT|1H|2H|Q[1-4])(Scored|Allowed)(Home|Away)?$/.exec(String(id || ""));
  if (!m) return String(id || "");
  const part = m[2] === "Q4" ? "OT" : m[2].replace("Q", "P"); /* ice hockey: three periods and overtime */
  return (m[1] === "a" ? "Team A" : "Team B") + (m[4] ? " " + m[4] : "") + " " + part + " " + m[3];
}

 
 
function countLast5Values(raw) {
   
  return String(raw == null ? "" : raw)
    .split(/[,;\s]+/)  
    .map(function (x) { return x.trim(); })
    .filter(function (x) { return x !== "" && ihStrictFinite(x); }).length;
}
 
 

 
function validateLast5SeriesInputs() {
  const issues = [];
  const flagged = new Set();
  const counts = {};
  const ids = last5SeriesFieldIds();
   
  ids.forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("last5-short-field");
    if (isVenueSplitLast5Field(id)) return;
    const raw = String(el.value || "").trim();
    if (!raw) return;
    const n = countLast5Values(raw);
    counts[id] = n;
     
    if (n > LAST5_MAX_GAMES) {
       
      issues.push(
        describeLast5Field(id) + ": " + n + " values; maximum is " + LAST5_MAX_GAMES + " (use the newest five).",
      );
      flagged.add(id);
    }
  });
   
  ids.forEach(function (id) {
    if (!/Scored$/.test(id) || isVenueSplitLast5Field(id)) return;
    const otherId = id.replace(/Scored$/, "Allowed");
    const elS = document.getElementById(id);
    const elA = document.getElementById(otherId);
    if (!elS || !elA) return;
    const nS = counts[id] || 0;
    const nA = counts[otherId] || 0;
     
    if ((nS || nA) && nS !== nA) {
      issues.push(describeLast5Field(id) + " has " + nS + " game(s) but Allowed has " + nA + " (must match).");
      flagged.add(id);
      flagged.add(otherId);
    }
  });
   
  flagged.forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("last5-short-field");
  });
  return issues;
}

 
 
 
 
