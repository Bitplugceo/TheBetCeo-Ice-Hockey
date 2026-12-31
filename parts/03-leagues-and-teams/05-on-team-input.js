/* PART of index.html. */

 
 
function clearAutoFill(changedSide = null) {
  unlockFetchBtn();
  setStatusText("", "");
  setFetchAuditIssues([]);
  resetResultsTable();
   
  if (changedSide === "A" || changedSide === "B") {
    AppState.context.data = defaultMassacreFetchContext();
    selectedTeamIds[changedSide] = null;
    g_lastFetchedTeams[changedSide] = "";
    setManualSource(changedSide);
     
    if (changedSide === "A") {
      g_injA = defaultInjuryMeta();
      hideInjuryBox("A");
    }
     
    if (changedSide === "B") {
      g_injB = defaultInjuryMeta();
      hideInjuryBox("B");
    }
    clearSideFields(changedSide);
    clearH2HFields();
  }   else {
    selectedTeamIds = { A: null, B: null };
    g_lastFetchedTeams = { A: "", B: "" };
    g_fetchMeta = defaultFetchMeta();
    clearSideFields("A");
    clearSideFields("B");
    clearH2HFields();
  }
  validateFetchSection();
}
 
function updateSectionLocks() {
  const league = document.getElementById("leagueSelect")?.value || "";
   
  if (!league) {
     
    [
      "marketSection",
      "teamASection",
      "teamBSection",
      "h2hSection"
    ].forEach(lockSection);
    unlockSection("espnSection");
    return;
  }
  unlockSection("marketSection");
  unlockSection("teamASection");
  unlockSection("teamBSection");
  unlockSection("h2hSection");
  unlockSection("espnSection");
}

 
 
function getDateKeyLocal(dateObj) {
  const d = new Date(dateObj);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return "" + y + m + day;
}
 
function getLocalDateKey(daysAhead = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysAhead);
  return getDateKeyLocal(d);
}
 
 
function setFixtureDay(offsetOrDate) {
  const todayBtn = document.getElementById("fixturesTodayBtn");
  const tomorrowBtn = document.getElementById("fixturesTomorrowBtn");
  if (!todayBtn || !tomorrowBtn) return;
  const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
  todayBtn.classList.toggle("active", !isAbs && offsetOrDate === 0);
  tomorrowBtn.classList.toggle("active", !isAbs && offsetOrDate === 1);
}
 

 
