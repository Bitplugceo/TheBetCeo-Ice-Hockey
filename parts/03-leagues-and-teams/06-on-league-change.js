/* PART of index.html. */




 

function onLeagueChange() {
  const _noAuto = !!window.__ihParlaySuppressAutoload;
  if (!window.__ihLabelInit) { try { window.__ihLabelInit = ihLabelCapture(); } catch (_e) {} }  
  ihWipeMatchState("league change");  
   
  if (g_activeFetchController) {
    g_activeFetchController.abort();
    g_activeFetchController = null;
  }
  _fixtureLoadToken++;
  closeDrop("dropA");
  closeDrop("dropB");
  unlockFetchBtn();
  setStatusText("", "");
  setFetchAuditIssues([]);
  resetResultsTable();
  const leagueVal = document.getElementById("leagueSelect")?.value || "";
  try { if (window.ihLeaguePicker && typeof window.ihLeaguePicker.refresh === "function") window.ihLeaguePicker.refresh(); } catch (_leagueLabelRefreshError) {}
  document.querySelectorAll(".wrapper input").forEach((i) => {
     
    if (i.type !== "checkbox") i.value = "";
    else i.checked = false;
    i.style.borderColor = "";
  });
  document.querySelectorAll(".wrapper textarea").forEach(function (t) { t.value = ""; });
  const dash = document.getElementById("syndicateDashboard");
  if (dash) dash.remove();
   
  const league = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueVal) : String(leagueVal).toLowerCase().trim());
  setFieldValues(FIELD_GROUPS.periodInputs);
  const teamMarketSection = document.getElementById("teamMarketSection");
   
  if (teamMarketSection) {
    teamMarketSection.style.gridTemplateColumns = "1fr 1fr";
  }
   
  const _isAutoFetch = isAutoFetchLeague(league);
  const _espnEl = document.getElementById("espnSection");
  if (_espnEl) _espnEl.style.display = _isAutoFetch || !leagueVal ? "block" : "none";
  const _marketLookupEl = document.getElementById("sportyLinesSection");
  if (_marketLookupEl) { _marketLookupEl.hidden = true; _marketLookupEl.style.display = "none"; }
   
   
   
   
  ["aQxSection", "bQxSection", "h2hQxSection"].forEach((id) => {  
    const el = document.getElementById(id);
    let _qOk = !!leagueVal;
    try { const _rp2 = getLeagueRegulationPeriods(leagueVal); if (_rp2 !== 3) _qOk = false; } catch (_qr) {}
    if (el) el.style.display = _qOk ? "block" : "none";
  });
  const marketCoreGrid = document.getElementById("marketCoreGrid");
  const ftMarketCell = document.getElementById("ftMarketCell");
  const h1MarketEl = document.getElementById("h1MarketSection");
   
  if (marketCoreGrid && ftMarketCell && h1MarketEl) {
     
    marketCoreGrid.style.gridTemplateAreas = '"ft teamAQ1" "h1 h2"';
    ftMarketCell.style.gridArea = "ft";
    h1MarketEl.style.gridArea = "h1";
    const h2El = document.getElementById("h2MarketSection"), teamAQ1El = document.getElementById("teamAQ1MarketSection");
    if (h2El) h2El.style.gridArea = "h2";
    if (teamAQ1El) teamAQ1El.style.gridArea = "teamAQ1";
  }
   
  const _periodFormatForMarkets = getLeagueRegulationPeriods(leagueVal);
   
   
   
  if (h1MarketEl) h1MarketEl.style.display = "none";
  const h2MarketEl = document.getElementById("h2MarketSection");
  if (h2MarketEl) h2MarketEl.style.display = "none";

  const teamAQ1MarketEl = document.getElementById("teamAQ1MarketSection");
  if (teamAQ1MarketEl) teamAQ1MarketEl.style.display = leagueVal && _periodFormatForMarkets === 3 ? "block" : "none";
  {  
    const _qxEl = document.getElementById("qxMarketSection");
    let _qxOk = !!leagueVal;
    try { const _rp = getLeagueRegulationPeriods(leagueVal); if (_rp !== 3) _qxOk = false; } catch (_qx) {}
     
    if (_qxEl) _qxEl.style.display = _qxOk ? "grid" : "none";
  }
   
  if (!_isAutoFetch) {
     
    ["aAutoTag", "bAutoTag", "h2hAutoTag"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
  }
  selectedTeamIds = { A: null, B: null };
  window.__ihPickedFixtureTeams = null;
  g_lastFetchedTeams = { A: "", B: "" };
  g_fetchMeta = defaultFetchMeta();
  AppState.context.data = defaultMassacreFetchContext();
   
  if (typeof defaultInjuryMeta === "function") {
    AppState.injuries.A = defaultInjuryMeta();
    AppState.injuries.B = defaultInjuryMeta();
  }
  setDisplayValues(FIELD_GROUPS.autoTags, "none");
  _schedCache.clear();
  _summaryCache.clear();
AppState.injuries.A = defaultInjuryMeta();
  AppState.injuries.B = defaultInjuryMeta();
  hideInjuryBox("A");
  hideInjuryBox("B");
  const fsel = document.getElementById("fixtureSelect");
   
  if (fsel) {
    fsel.innerHTML = '<option value="">— Select match —</option>';
    fsel.value = "";
  }
   
  if (!league) {
    lockFrom("marketSection");
    const _eNo = document.getElementById("espnSection"); if (_eNo) { _eNo.style.display = "block"; unlockSection("espnSection"); }
    accordionOpen("leagueSection");
    if (!_noAuto) loadFixtures(window.__ihFixtureDay || 0);
    validateFetchSection();
    return;
  }
  updateSectionLocks();
   
  if (_isAutoFetch) {
    accordionOpen("espnSection");
    ihVisibleWipe(false);  
    try { window.__ihLabelLeague = ihLabelCapture(); } catch (_e) {}  
     
    if (!_noAuto) loadFixtures(window.__ihFixtureDay || 0);
  }   else {
    accordionOpen();
    try { window.__ihLabelLeague = ihLabelCapture(); } catch (_e) {}  
  }
  validateFetchSection();
}
 
function applySystemTheme() {
   
  try {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.body.classList.toggle("dark-mode", !!prefersDark);
  } catch (_e) {
  }
}

 
 
(function applySavedTheme() {
  applySystemTheme();
   
  try {
     
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
       
      if (mq.addEventListener) {
        mq.addEventListener("change", applySystemTheme);
      }   else if (mq.addListener) {
        mq.addListener(applySystemTheme);
      }
    }
  } catch (_e2) {
  }
   
  try {
    localStorage.removeItem("theme");
  } catch (_e3) { if (typeof reportSoftFailure === "function") reportSoftFailure("localStorage", _e3); }
})();
