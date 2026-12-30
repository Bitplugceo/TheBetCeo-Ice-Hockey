/* PART of index.html. */

 
 






 
 
function ihVisibleWipe(keepTeams) {
  const root = document.querySelector(".wrapper") || document;
   
  root.querySelectorAll("input, textarea").forEach((i) => {
    if (keepTeams && (i.id === "teamAName" || i.id === "teamBName")) return;
    if (i.type === "checkbox" || i.type === "radio") i.checked = false; else i.value = "";
    i.style.borderColor = "";
  });
  document.querySelectorAll(".autofill-indicator").forEach((t) => { if (t.id !== "marketLinesOnlyTag") t.style.display = "none"; });
  ["ihCrossLeagueNote", "ihH1EstNote", "syndicateDashboard"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
  try { setStatusText("", ""); } catch (_e) {}
  try { setFetchAuditIssues([]); } catch (_e) {}
  try { resetResultsTable(); } catch (_e) {}
  const t = document.getElementById("results"); if (t) t.style.display = "none";
  try { if (typeof applyLast10SeriesAlert === "function") applyLast10SeriesAlert(); } catch (_e) {}
  try { if (typeof renderHeaderErrorState === "function") renderHeaderErrorState(); } catch (_e) {}
  ["leagueSection", "marketSection", "teamASection", "teamBSection", "h2hSection"].forEach((id) => { try { closeSection(id); } catch (_e) {} });
  try { openSection("espnSection"); } catch (_e) {}
}

 
 
/* LOCKED INPUT onFixtureSelect: owner order, do not change. */
function onFixtureSelect() {
  const select = document.getElementById("fixtureSelect");
  const opt = select && select.options[select.selectedIndex];
  if (!opt || !opt.value) { ihWipeMatchState("select-match placeholder"); return; }  
  { const ls = document.getElementById("leagueSelect"), lk = opt.dataset.league || "";
    if (ls && lk && ls.value !== lk && Array.from(ls.options).some(function (o) { return o.value === lk; })) { window.__ihPendingFixture = opt.value; ls.value = lk; onLeagueChange(); return; } }
   
  pickFixture(
    opt.dataset.home || "",
    opt.dataset.homeId || "",
    opt.dataset.away || "",
    opt.dataset.awayId || "",
    opt.dataset.eventDate || "",
  );
  window.__ihFixtureNeutral = opt.dataset.neutralSite === "true";
}
/* END LOCKED INPUT */
 
/* LOCKED INPUT pickFixture: owner order, do not change. */
function pickFixture(homeName, homeId, awayName, awayId, eventDate) {
  ihWipeMatchState("match change");  
  closeDrop("dropA");
  closeDrop("dropB");
  resetResultsTable();
  const _prevDash = document.getElementById("syndicateDashboard");
  if (_prevDash) _prevDash.remove();
  acknowledgeGlobalEngineAlert();
  setFetchAuditIssues([]);
  AppState.context.data = defaultMassacreFetchContext();
  AppState.injuries.A = defaultInjuryMeta();
  AppState.injuries.B = defaultInjuryMeta();
  g_fetchMeta = defaultFetchMeta();
  clearSideFields("A");
  clearSideFields("B");
  clearH2HFields();
   
  const _pFlds = [
    "ftMarket",
    "p1Market",
    "handicapMarket",
    "teamAQ1Market",
    "teamBQ1Market",
    "teamAMarket",
    "teamBMarket",
    "hqMarket",
    "lqMarket",
    "q1Market",
    "q2Market",
    "q3Market",
    "q4Market"];
   
  _pFlds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  document.getElementById("teamAName").value = homeName;
  document.getElementById("teamBName").value = awayName;
  selectedTeamIds.A = String(homeId || "");
  selectedTeamIds.B = String(awayId || "");
  let pickedLeagueMeta = null;
  try { pickedLeagueMeta = typeof window.getSelectedIceHockeyLeagueMeta === "function" ? window.getSelectedIceHockeyLeagueMeta() : null; } catch (_pickedMetaError) {}
  window.__ihPickedFixtureTeams = {
    tournamentId: pickedLeagueMeta && pickedLeagueMeta.id ? String(pickedLeagueMeta.id) : "",
    A: { id: String(homeId || ""), name: String(homeName || "") },
    B: { id: String(awayId || ""), name: String(awayName || "") },
  };
  validateFetchSection();
  accordionOpen("espnSection");
  ihVisibleWipe(true);  
   
  {
    setStatusHTML('<span class="spinner"></span>Ice hockey match selected. Fetching team history...', "loading");
    const _fastP = window.ihFastRepredict && typeof window.ihFastRepredict.tryApplyForSelectedFixture === "function" ? window.ihFastRepredict.tryApplyForSelectedFixture() : null;
    const _inputsP = _fastP || withErrorBoundary(fetchMatchData, "fetchESPN_pickFixture")();
    const _linesP = ihAutoFetchLines();
    window.__ihFixtureFetchP = Promise.all([_inputsP, _linesP]).then((r) => {
      try { if (r[0] && r[0].fast && r[0].snap && window.ihFastRepredict) window.ihFastRepredict.fastNote(r[0].snap); } catch (_n) {}
      return r[0];
    });
    const load = { gen: window.__ihMatchGen || 0, p: window.__ihFixtureFetchP };
    g_ihLoading = load; load.p.catch(() => {}).then(() => { if (g_ihLoading === load) g_ihLoading = null; });
    if (window.iceHockeyModel && window.iceHockeyModel.warm) window.iceHockeyModel.warm(_inputsP);
  }
}
/* END LOCKED INPUT */
/* Design: Run answers at once. Pressed while the match is still loading it is remembered and starts the moment the inputs
   are in; after IH_RUN_WAIT_MS it runs with what is there, so it can never hang. Opening another match drops it. */
let g_ihLoading = null, g_ihRunQueued = 0;
const IH_RUN_WAIT_MS = 12000;
function ihRequestRun() {
  const L = g_ihLoading, id = ++g_ihRunQueued;
  if (!L || L.gen !== (window.__ihMatchGen || 0)) return runEngine();
  const t = document.getElementById("results");
  if (t) { t.innerHTML = '<tr><td colspan="5"><span class="spinner"></span>Predicting as soon as the last 10 are in…</td></tr>'; t.style.display = "table"; }
  return Promise.race([L.p.catch(() => null), new Promise((res) => setTimeout(res, IH_RUN_WAIT_MS))]).then(() => {
    if (id !== g_ihRunQueued || L.gen !== (window.__ihMatchGen || 0)) return false;
    if (t && t.querySelector(".spinner")) resetResultsTable();
    return runEngine();
  });
}
window.ihRequestRun = ihRequestRun;
