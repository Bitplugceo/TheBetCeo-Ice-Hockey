/* PART of index.html. */

 
 
 
 
 
 
 
 
 
 




 
 
 
 
 
function ihPickSide(p) {
  var t = String(p && p.pick || "").trim().toUpperCase();
  if (/^(TEAM\s*A|HOME)\b/.test(t)) return "home";
  if (/^(TEAM\s*B|AWAY)\b/.test(t)) return "away";
  return "";
}
 
 
 
 
 
 
 
 
 
 
 
 
 

 
 
 
 
 


 
 



 
 
 
 
 



 



 
 
 
 
 
 
 
 
 
 
 

 
 
 
(function () {
  if (typeof document === "undefined") return;
   
  function relabel() {
var a = String((document.getElementById("teamAName") || {}).value || "").trim() || "Team A", b = String((document.getElementById("teamBName") || {}).value || "").trim() || "Team B";
[ [ "aFTH2H", a, "home"], ["bFTH2H", b, "away"]].forEach(function (x) {
      var el = document.getElementById(x[0]); if (el) { el.placeholder = x[1] + " (" + x[2] + ") goals in H2H, newest first"; el.setAttribute("aria-label", el.placeholder); }
    });
  }
  window.ihRelabelH2H = relabel;
  document.addEventListener("input", function (e) { if (e && e.target && (e.target.id === "teamAName" || e.target.id === "teamBName")) relabel(); });
   
  document.addEventListener("DOMContentLoaded", function () {
    relabel();
    var lk = ihCurLeague();
    var lookup = document.getElementById("sportyLinesSection");
    var isAuto = lk && typeof isAutoFetchLeague === "function" && isAutoFetchLeague(lk);
    if (lookup) { lookup.hidden = !!isAuto; lookup.style.display = isAuto ? "none" : "block"; }

  });
})();

 
 
 

 
 
function ihCurLeague() { return String((document.getElementById("leagueSelect") || {}).value || ""); }

 
 
 
 

 
 

 
 
function ihFixtureStartMs() {
   
  try {
    var sel = document.getElementById("fixtureSelect"), opt = sel && sel.options[sel.selectedIndex];
    var ed = opt && opt.dataset && opt.dataset.eventDate;
    if (!ed) { var fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null; ed = fm && (fm.eventDate || fm.startTimestamp); }
    if (!ed) return 0;
    var ms = typeof ed === "number" ? (ed < 1e12 ? ed * 1000 : ed) : Date.parse(ed);
    return Number.isFinite(ms) ? ms : 0;
  } catch (_e) { return 0; }
}

 
 
 
 

 

 


 
 

 

 
 
 
 

 

 
 
 
 
 
 
 




 

 
 
 
 

 
 
(function () {
  if (typeof document === "undefined") return;
   
  document.addEventListener("DOMContentLoaded", function () {

    var c = document.getElementById("clearBtn");
     
    if (c) c.addEventListener("click", function () {

      document.querySelectorAll("textarea").forEach(function (t) { t.value = ""; });
      ["teamAName", "teamBName"].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ""; });
      window.__ihSeasonInfo = {}; window.__ihH2HInfo = {};
      ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "none"; });
    });

  });
})();

 
 

 
 
 

 
