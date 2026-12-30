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
      return r[0];
    });
    const load = { gen: window.__ihMatchGen || 0, p: window.__ihFixtureFetchP };
    g_ihLoading = load; load.p.catch(() => {}).then((r) => { if (g_ihLoading === load) g_ihLoading = null; ihShowPredicted(load.gen, r); });
    if (window.iceHockeyModel && window.iceHockeyModel.warm) window.iceHockeyModel.warm(_inputsP);
  }
}
/* END LOCKED INPUT */
/* Design: Run answers at once. Pressed while the match is still loading it is remembered and starts the moment the inputs
   are in; after IH_RUN_WAIT_MS it runs with what is there, so it can never hang. Opening another match drops it. */
let g_ihLoading = null, g_ihRunQueued = 0;
const IH_RUN_WAIT_MS = 12000;
/* Owner's order of 30 Dec 2026: a chosen match that is predicted already shows its table by itself, as if Run was pressed. Until Run is pressed it is only shown: no pick is saved and the learner writes nothing. */
let g_ihShown = null;
function ihOnlyShown() { return g_ihShown !== null && g_ihShown === (window.__ihMatchGen || 0); }
async function ihShowPredicted(gen, r) {
  const same = () => gen === (window.__ihMatchGen || 0) && g_ihRunFor !== gen, id = String((document.getElementById("fixtureSelect") || {}).value || "");
  if (window.IH_SHADOW === true || window.__ihAutoParlayRunning === true || !id || !same() || !(r && r.fast || window.IHAutoParlay && typeof window.IHAutoParlay.saved === "function" && window.IHAutoParlay.saved(id))) return;
  for (let i = 0; i < 100 && window.__engineRunInProgress && same(); i++) await new Promise((go) => setTimeout(go, 100));
  if (same() && !window.__engineRunInProgress) { g_ihShown = gen; await runEngine(); }
}
/* the Run button: only the lines of now are read, and the match is predicted again with the numbers that stand there. A line typed by hand stays */
let g_ihRunFor = null;
const IH_LINES_NEW_MS = 60000;
async function ihRunFresh() {
  const gen = window.__ihMatchGen || 0, meta = window.__ihAutoFillMeta || {}, own = Array.from(document.querySelectorAll('input[id$="Market"]')).filter((el) => meta[el.id] && el.value && String(meta[el.id].text) === String(el.value).trim());
  for (let i = 0; i < 100 && window.__engineRunInProgress; i++) await new Promise((go) => setTimeout(go, 100));
  const at = own.length ? Math.min(...own.map((el) => Number(meta[el.id].at) || 0)) : 0;
  if (at && Date.now() - at > IH_LINES_NEW_MS) {
    const old = own.map((el) => [el, el.value, meta[el.id]]); old.forEach((x) => { x[0].value = ""; delete meta[x[0].id]; });
    const out = await ihAutoFetchLines(); if (gen !== (window.__ihMatchGen || 0)) return false;
    if (!(out && out.ok)) { old.forEach((x) => { if (!String(x[0].value || "").trim()) { x[0].value = x[1]; meta[x[0].id] = x[2]; } }); ihAutoLinesStatus("The newest lines could not be read just now. This is on the lines of " + new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + ".", "warn"); }
  }
  return gen === (window.__ihMatchGen || 0) ? runEngine() : false;
}
function ihRequestRun() {
  g_ihShown = null; g_ihRunFor = window.__ihMatchGen || 0;
  const L = g_ihLoading, id = ++g_ihRunQueued;
  if (!L || L.gen !== (window.__ihMatchGen || 0)) return ihRunFresh();
  const t = document.getElementById("results");
  if (t) { t.innerHTML = '<tr><td colspan="5"><span class="spinner"></span>Predicting as soon as the last 10 are in…</td></tr>'; t.style.display = "table"; }
  return Promise.race([L.p.catch(() => null), new Promise((res) => setTimeout(res, IH_RUN_WAIT_MS))]).then(() => {
    if (id !== g_ihRunQueued || L.gen !== (window.__ihMatchGen || 0)) return false;
    if (t && t.querySelector(".spinner")) resetResultsTable();
    return ihRunFresh();
  });
}
window.ihRequestRun = ihRequestRun;
