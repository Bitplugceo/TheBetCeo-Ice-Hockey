/* PART of index.html. */

 
 
function ihLabelRestore(snap) {
  if (!snap) return 0;
  let n = 0;
  const setAttr = (el, a, v) => { if (v == null) { if (el.hasAttribute(a)) { el.removeAttribute(a); n++; } } else if (el.getAttribute(a) !== v) { el.setAttribute(a, v); n++; } };
   
  snap.map.forEach((d, el) => {
    if (!el.isConnected) return;
    if (el.innerHTML !== d.html) { el.innerHTML = d.html; n++; }
    setAttr(el, "class", d.cls); setAttr(el, "style", d.style); setAttr(el, "title", d.title);
    if (el.hidden !== d.hidden) { el.hidden = d.hidden; n++; }
  });
  const root = document.querySelector(".wrapper");
   
  if (root) root.querySelectorAll("*").forEach((el) => {  
    if (snap.all.has(el) || !el.isConnected) return;
    if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,button,.last5-label-note")) return;
    let p = el.parentElement, ownedByLabel = false;
    while (p && p !== root) { if (snap.map.has(p)) { ownedByLabel = true; break; } p = p.parentElement; }
    if (ownedByLabel) return;  
    if (el.querySelector(IH_LABEL_FORM_SEL) || el.matches(IH_LABEL_FORM_SEL)) return;
    el.remove(); n++;
  });
  try { if (typeof window.ihUpdateSampleCountLabels === "function") window.ihUpdateSampleCountLabels(); } catch (_c) {}
  return n;
}

 
 



function ihWipeMatchState(reason) {
  window.__ihMatchGen = (window.__ihMatchGen || 0) + 1;
  window.__ihGamesUsed = null; ihShowGames(); /* the games of the match before are forgotten */
  try { if (g_activeFetchController) { g_activeFetchController.abort(); g_activeFetchController = null; } } catch (_e) {}
  window.__espnCoreFetchGen = (window.__espnCoreFetchGen || 0) + 1;
   
  if (window.__engineRunInProgress) {  
    window.__ihRunSeq = (window.__ihRunSeq || 0) + 1;
    window.__engineRunInProgress = false;
    const _rb = document.getElementById("runBtn"); if (_rb) _rb.disabled = false;
  }
  try { unlockFetchBtn(); } catch (_e) {}
   
  ["teamAName", "teamBName", "ftMarket", "p1Market", "handicapMarket", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "hqMarket", "lqMarket", "q1Market", "q2Market", "q3Market", "q4Market"].forEach((id) => {
    const el = document.getElementById(id); if (el) { el.value = ""; el.style.borderColor = ""; }
  });
  try { clearSideFields("A"); clearSideFields("B"); } catch (_e) {}
  try { clearH2HFields(); if (window.ihRelabelH2H) window.ihRelabelH2H(); } catch (_e) {}
  ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag"].forEach((id) => { const el = document.getElementById(id); if (el) el.style.display = "none"; });
  try { closeDrop("dropA"); closeDrop("dropB"); } catch (_e) {}
  selectedTeamIds = { A: null, B: null };
  window.__ihPickedFixtureTeams = null;
  g_lastFetchedTeams = { A: "", B: "" };
  g_fetchMeta = defaultFetchMeta();
  AppState.context.data = defaultMassacreFetchContext();
  AppState.injuries.A = defaultInjuryMeta(); AppState.injuries.B = defaultInjuryMeta();
  try { g_injA = defaultInjuryMeta(); g_injB = defaultInjuryMeta(); } catch (_e) {}
  try { hideInjuryBox("A"); hideInjuryBox("B"); } catch (_e) {}
  try { _schedCache.clear(); _summaryCache.clear(); } catch (_e) {}
  window.__seriesDateCache = {};
  window.__ihCrossLeague = null; window.__ihSeasonInfo = {}; window.__ihH2HInfo = {};
  window.__lastRunParsed = null; window.__lastRunFinalPicks = null; window.__lastRunFinalLines = null;
  window.__lastRunLeague = null; window.__lastRunFixtureMeta = null;
  const _xl = document.getElementById("ihCrossLeagueNote"); if (_xl) { _xl.style.display = "none"; _xl.textContent = ""; }
  const _ss = document.getElementById("sportyStatus"); if (_ss) _ss.textContent = "Find the fixture and fill market line fields only.";
  try { acknowledgeGlobalEngineAlert(); } catch (_e) {}
  try { setFetchAuditIssues([]); } catch (_e) {}
  setStatusText("", "");
  resetResultsTable();
  const _dash = document.getElementById("syndicateDashboard"); if (_dash) _dash.remove();
  try { if (typeof applyLast10SeriesAlert === "function") applyLast10SeriesAlert(); } catch (_e) {}
  try { validateFetchSection(); } catch (_e) {}
  const _bm = document.getElementById("marketAutoStatus"); if (_bm) { _bm.textContent = ""; _bm.style.color = ""; }
  ["ihCrossLeagueNote", "ihH1EstNote"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
   
  try {  
    const _snap = /league/.test(String(reason || "")) ? window.__ihLabelInit : (window.__ihLabelLeague || window.__ihLabelInit);
    window.__ihLabelRestored = ihLabelRestore(_snap);
  } catch (_e) {}
  /* a new match takes back the alarms about loading; one about the storage or a crash stays until it is tapped away */
  try { if (typeof AppState !== "undefined" && AppState.ui && !ownAlarm()) AppState.ui.alertNeedsReview = false; if (typeof renderHeaderErrorState === "function") renderHeaderErrorState(); } catch (_e) {}
  try { engineDebug("match state wiped", { reason: reason || "", gen: window.__ihMatchGen }); } catch (_e) {}
  return window.__ihMatchGen;
}
