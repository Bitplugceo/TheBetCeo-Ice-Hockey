/* PART of index.html. */
 

 
 




 
 

 
 
 
 
 

 
 


 

 
 

 
 
 

 
 
 
  

 
 
 
 
 

 
 
 

 
 


 



 
 

 


 
 

 
 
 

 

 
 



 
 

 

 
 
function last10SeriesFieldIds() {
   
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
 

 
 
function isVenueSplitLast10Field(id) {
  return /Home$|Away$/.test(String(id || ""));
}
 

 
 



 
 

 
 
const LAST10_MAX_GAMES = 10;
 

 
 
function describeLast10Field(id) {
  const m = /^([ab])(FT|1H|2H|Q[1-4])(Scored|Allowed)(Home|Away)?$/.exec(String(id || ""));
  if (!m) return String(id || "");
  const part = m[2] === "Q4" ? "OT" : m[2].replace("Q", "P"); /* ice hockey: three periods and overtime */
  return (m[1] === "a" ? "Team A" : "Team B") + (m[4] ? " " + m[4] : "") + " " + part + " " + m[3];
}

 
 
function countLast10Values(raw) {
   
  return String(raw == null ? "" : raw)
    .split(/[,;\s]+/)  
    .map(function (x) { return x.trim(); })
    .filter(function (x) { return x !== "" && ihStrictFinite(x); }).length;
}
 
 

 
function validateLast10SeriesInputs() {
  const issues = [];
  const flagged = new Set();
  const counts = {};
  const ids = last10SeriesFieldIds();
   
  ids.forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("last10-short-field");
    if (isVenueSplitLast10Field(id)) return;
    const raw = String(el.value || "").trim();
    if (!raw) return;
    const n = countLast10Values(raw);
    counts[id] = n;
     
    if (n > LAST10_MAX_GAMES) {
       
      issues.push(
        describeLast10Field(id) + ": " + n + " values; maximum is " + LAST10_MAX_GAMES + " (use the newest ten).",
      );
      flagged.add(id);
    }
  });
   
  ids.forEach(function (id) {
    if (!/Scored$/.test(id) || isVenueSplitLast10Field(id)) return;
    const otherId = id.replace(/Scored$/, "Allowed");
    const elS = document.getElementById(id);
    const elA = document.getElementById(otherId);
    if (!elS || !elA) return;
    const nS = counts[id] || 0;
    const nA = counts[otherId] || 0;
     
    if ((nS || nA) && nS !== nA) {
      issues.push(describeLast10Field(id) + " has " + nS + " game(s) but Allowed has " + nA + " (must match).");
      flagged.add(id);
      flagged.add(otherId);
    }
  });
   
  flagged.forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("last10-short-field");
  });
  return issues;
}

 
 
 
 
function applyLast10SeriesAlert(issues) {
  const banner = document.getElementById("last10SeriesAlert");
  let list;
   
  try {
    list = issues || validateLast10SeriesInputs();
  } catch (_e10) {
    list = [];
    if (typeof logDebug === "function") logDebug("validateLast10SeriesInputs failed", _e10);
  }
  if (!Array.isArray(list)) list = [];
   
  if (list.length) {
    document.body.classList.add("ih-last10-alert");
     
    if (banner) {
      banner.classList.add("visible");
       
      banner.textContent = "⚠ LAST-10 INPUT — " + list.length + " field(s) need a look. " + list[0];
    }
     
    if (typeof setStatusText === "function") {
      setStatusText("⚠ Last-10 input validation: " + list.length + " field(s) need a look. " + list[0], "err");
    }
  }   else {
    document.body.classList.remove("ih-last10-alert");
     
    if (banner) {
      banner.classList.remove("visible");
      banner.textContent = "";
    }
    if (/^⚠ Last-10 input validation:/.test(String((document.getElementById("fetchStatus") || {}).textContent || "")) && typeof setStatusText === "function") setStatusText("", "");
  }
  return list;
}
 
function bindLast10SeriesGuards() {
  if (window.__last10SeriesGuardsBound) return;
  window.__last10SeriesGuardsBound = true;
   
  last10SeriesFieldIds().forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () { applyLast10SeriesAlert(); });
    el.addEventListener("change", function () { applyLast10SeriesAlert(); });
  });
}
