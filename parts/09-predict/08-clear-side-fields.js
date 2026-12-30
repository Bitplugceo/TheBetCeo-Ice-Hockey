/* PART of index.html. */
 
function clearSideFields(side) {
   
  const ids =
    side === "A"
      ? [
          "aFTScored",
          "aFTAllowed",
          "aFTScoredHome",
          "aFTAllowedHome",
          "aFTScoredAway",
          "aFTAllowedAway"]
      : [
          "bFTScored",
          "bFTAllowed",
          "bFTScoredHome",
          "bFTAllowedHome",
          "bFTScoredAway",
          "bFTAllowedAway"];
   
  ids.forEach((id) => {
    const el = document.getElementById(id);
     
    if (el) {
      el.value = "";
       
      if (id.includes("Home") || id.includes("Away")) {
         
        if (el.parentElement) {
           
          if (side === "A") {
            el.parentElement.style.display = id.includes("Home") ? "block" : "none";
          }   else {
            el.parentElement.style.display = id.includes("Away") ? "block" : "none";
          }
        }
      }
    }
  });
   
  const venueSection = document.getElementById(
    side === "A" ? "aVenueSplitSection" : "bVenueSplitSection",
  );
  if (venueSection) venueSection.style.display = "none";
  try { ihVenueSkipNotice(side, ""); window.__ihFixtureNeutral = false; } catch (_vsn) {}
  try { ["Scored", "Allowed"].forEach(function (m) { for (let q = 1; q <= 4; q++) { ["", "Home", "Away"].forEach(function (v) { const _qe = document.getElementById((side === "A" ? "a" : "b") + "Q" + q + m + v); if (_qe) _qe.value = ""; }); } }); } catch (_qcl) {}
  const tagIds = side === "A" ? ["aAutoTag"] : ["bAutoTag"];
   
  tagIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  if (side === "A") AppState.injuries.A = defaultInjuryMeta();
  if (side === "B") AppState.injuries.B = defaultInjuryMeta();
  hideInjuryBox(side);
  if (typeof applyLast10SeriesAlert === "function") applyLast10SeriesAlert();
}
 
function clearH2HFields() {
   
  [
    "aFTH2H",
    "bFTH2H",
    ...IH_H2H_Q_IDS].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const h2hTag = document.getElementById("h2hAutoTag");
  if (h2hTag) h2hTag.style.display = "none";
}
