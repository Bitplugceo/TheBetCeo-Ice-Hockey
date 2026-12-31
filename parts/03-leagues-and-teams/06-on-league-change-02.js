/* PART of index.html. */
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
