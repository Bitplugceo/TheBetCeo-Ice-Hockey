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
  try { if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert(); } catch (_e) {}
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
 
