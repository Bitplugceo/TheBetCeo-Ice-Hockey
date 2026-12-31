/* PART of index.html. */
 

 
 




 
 

 
 
 
 
 

 
 


 

 
 

 
 
 

 
 
 
  

 
 
 
 
 

 
 
 

 
 


 



 
 

 


 
 

 
 
 

 

 
 



 
 

 

 
 
function last5SeriesFieldIds() {
   
  const ids = [];
  ["a", "b"].forEach((p) => {
    ["FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4"].forEach((m) => {
      ids.push(p + m + "Scored", p + m + "Allowed");
       
      if (m === "FT" || m === "1H" || m === "2H" || /^Q[1-4]$/.test(m)) {
        ["Home", "Away"].forEach((v) => ids.push(p + m + "Scored" + v, p + m + "Allowed" + v));
      }
    });
  });
  return ids;
}
 

 
 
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

 
 
 
 
function applyLast5SeriesAlert(issues) {
  const banner = document.getElementById("last5SeriesAlert");
  let list;
   
  try {
    list = issues || validateLast5SeriesInputs();
  } catch (_e10) {
    list = [];
    if (typeof logDebug === "function") logDebug("validateLast5SeriesInputs failed", _e10);
  }
  if (!Array.isArray(list)) list = [];
   
  if (list.length) {
    document.body.classList.add("ih-last5-alert");
     
    if (banner) {
      banner.classList.add("visible");
       
      banner.textContent = "⚠ LAST-10 INPUT — " + list.length + " field(s) need a look. " + list[0];
    }
     
    if (typeof setStatusText === "function") {
      setStatusText("⚠ Last-10 input validation: " + list.length + " field(s) need a look. " + list[0], "err");
    }
  }   else {
    document.body.classList.remove("ih-last5-alert");
     
    if (banner) {
      banner.classList.remove("visible");
      banner.textContent = "";
    }
    if (/^⚠ Last-10 input validation:/.test(String((document.getElementById("fetchStatus") || {}).textContent || "")) && typeof setStatusText === "function") setStatusText("", "");
  }
  return list;
}
 
function bindLast5SeriesGuards() {
  if (window.__last5SeriesGuardsBound) return;
  window.__last5SeriesGuardsBound = true;
   
  last5SeriesFieldIds().forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () { applyLast5SeriesAlert(); });
    el.addEventListener("change", function () { applyLast5SeriesAlert(); });
  });
}
