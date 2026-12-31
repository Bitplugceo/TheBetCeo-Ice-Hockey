/* PART of index.html. */
/* LOCKED INPUT loadFixtures: owner order, do not change. */
async function loadFixtures(offsetOrDate = 0) {
  const myToken = ++_fixtureLoadToken;
  const league = document.getElementById("leagueSelect")?.value || "";
  const toolbar = document.getElementById("fixtureToolbar");
  const sel = document.getElementById("fixtureSelect");
  if (!toolbar || !sel) return;
  const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
  const offset = isAbs ? 0 : Number(offsetOrDate) || 0;
  if (!isAbs) window.__ihFixtureDay = offset;
  if (!/^ih_/.test(String(league))) {
    toolbar.style.display = "flex";
    sel.style.display = "block";
    setFixtureDay(offset);
    sel.innerHTML = '<option value="">Loading ice hockey matches...</option>';
    try { if (typeof window.ihLoadDayFixtures === "function") await window.ihLoadDayFixtures(offset, myToken); } catch (err) { engineDebug("ihLoadDayFixtures failed", { error: err && err.message || String(err) }); }
    return;
  }
  if (!isAbs && typeof window.ihRenderDayLeagues === "function") { try { await window.ihRenderDayLeagues(offset); } catch (_e) {} if (myToken !== _fixtureLoadToken) return; }
  const absoluteDateKey = isAbs ? dateStringToLocalKey(offsetOrDate) : "";
  toolbar.style.display = "flex";
  sel.style.display = "block";
  setFixtureDay(isAbs ? offsetOrDate : offset);
  sel.innerHTML = '<option value="">Loading ice hockey matches...</option>';
  sel.value = "";
  ihWipeMatchState("ice hockey fixture list reload");
  validateFetchSection();
  try {
    await window.loadFixturesIceHockey(league, offset, myToken, absoluteDateKey);
  } catch (err) {
    if (myToken !== _fixtureLoadToken) return;
    engineDebug("loadFixturesIceHockey failed", { error: err?.message || String(err), league: league });
    sel.innerHTML = '<option value="">Unable to load ice hockey matches — enter teams manually</option>';
  }
}
/* END LOCKED INPUT */


 


/* LOCKED INPUT fetchMatchData: owner order, do not change. */
async function fetchMatchData() {
  const league = String(document.getElementById("leagueSelect")?.value || "");
  if (!/^ih_/.test(league)) {
    setStatusText("❌ Select an ice hockey competition.", "err");
    return { ok: false, reason: "ice-hockey-league-required" };
  }
  return window.fetchIceHockeyTeamStats();
}
/* END LOCKED INPUT */


 
 


 
 



 
 
 

 

 
 

 

 
 
function getFixtureSideRole(side) {

  return side === "A" ? "home" : side === "B" ? "away" : "";
}

function ihIsNeutralFixture(ctx) {
  try {
    var root = ctx || (typeof AppState !== "undefined" && AppState.context ? AppState.context.data : null) || {};
    if (root.neutral === true || root.venue?.neutral === true || root.fixtureMeta?.neutralSite === true ||
        root.fixtureMeta?.venue?.neutral === true || root.competition?.neutralSite === true) return true;
    if (window.__ihFixtureNeutral === true) return true;
  } catch (_n) {}
  return false;
}

