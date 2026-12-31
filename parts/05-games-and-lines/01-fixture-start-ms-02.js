/* PART of index.html. */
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

 
 
 
 

 

 


 
 

 

 
 
 
 

 

 
 
 
 
 
 
 




 

 
 
 
 

 
 
