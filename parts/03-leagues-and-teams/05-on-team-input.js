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
 

 
function dateStringToLocalKey(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  return m[1] + m[2] + m[3];
}

 
 
 

 
 



 
 
/* LOCKED INPUT fetchLeagueTeamCatalog: owner order, do not change. */
async function fetchLeagueTeamCatalog(league, searchQuery = "") {
  if (/^ih_/.test(String(league || ""))) {
    return await window.srHockeyTeamsForLeague(searchQuery);
  }
  return [];
}
/* END LOCKED INPUT */

 
 
function highlight(name, query) {
  const rawQ = String(query || "").trim();
  if (!rawQ) return safeText(name);
const text = String(name || ""), m = new RegExp(rawQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").exec(text);
if (!m) return safeText(name);
return safeText(text.slice(0, m.index)) + "<strong>" + safeText(m[0]) + "</strong>" + safeText(text.slice(m.index + m[0].length));;
}
 
function closeDrop(dropId) {
  const drop = document.getElementById(dropId);
   
  if (drop) {
    drop.style.display = "none";
    drop.innerHTML = "";
  }
  if (activeDropTeam === (dropId === "dropA" ? "A" : "B")) activeDropTeam = null;
}

 
 
function selectTeam(side, name, id) {
  const inputId = side === "A" ? "teamAName" : "teamBName";
  const dropId = side === "A" ? "dropA" : "dropB";
  document.getElementById(inputId).value = name;
  selectedTeamIds[side] = id || null;
  closeDrop(dropId);
  activeDropTeam = null;
  validateFetchSection();
}
 
 
async function onTeamInput(side) {
  const inputId = side === "A" ? "teamAName" : "teamBName";
  const dropId = side === "A" ? "dropA" : "dropB";
  const input = document.getElementById(inputId);
  const drop = document.getElementById(dropId);
  const val = input.value.trim();
  const league = document.getElementById("leagueSelect").value;
  const normVal = normalizeTeamName(val);
   
  if (normVal !== g_lastFetchedTeams[side]) {
     
    if (g_lastFetchedTeams[side]) {
      clearAutoFill(side);
    }   else {
      setStatusText("", "");
      setFetchAuditIssues([]);
      resetResultsTable();
    }
  }
  selectedTeamIds[side] = null;
  validateFetchSection();
  /* a search that still runs is stopped at every change of the box, also when the box is emptied */
  if (g_teamSearchControllers[side]) g_teamSearchControllers[side].abort();
  if (!val) {
    closeDrop(dropId);
    return;
  }
   
  if (!isAutoFetchLeague(league)) {
    closeDrop(dropId);
    return;
  }
   
  g_teamSearchControllers[side] = new AbortController();
  const currentSignal = g_teamSearchControllers[side].signal;
   
  try {
    const teams = await fetchLeagueTeamCatalog(league, val);
    if (currentSignal.aborted) return;
    const matches = teams.filter((t) => normalizeTeamName(t.name).includes(normVal)).slice(0, 20);
     
    if (!matches.length) {
      closeDrop(dropId);
      return;
    }
    drop.innerHTML = "";
    const group = document.createElement("div");
    group.className = "group-label";
    group.textContent = league.toUpperCase();
    drop.appendChild(group);
     
    matches.forEach((team) => {
      const div = document.createElement("div");
      div.dataset.id = team.id;
      div.dataset.name = team.name;
      div.innerHTML = highlight(team.name, val);
      div.addEventListener("mousedown", () => selectTeam(side, team.name, team.id));
      drop.appendChild(div);
    });
    drop.style.display = "block";
    activeDropTeam = side;
    validateFetchSection();
  } catch (err) {
     
    if (!currentSignal.aborted) {
      closeDrop(dropId); /* the names of the search before do not stay open */
      console.error("[IH Engine] Autocomplete fetch failed", err);
    }
  }
}

 
 
document.addEventListener("click", (e) => {
   
  if (!e.target.closest(".autocomplete-wrap")) {
    closeDrop("dropA");
    closeDrop("dropB");
  }
});

 
 
document.addEventListener("keydown", (e) => {
  if (!activeDropTeam) return;
  const dropId = activeDropTeam === "A" ? "dropA" : "dropB";
  const drop = document.getElementById(dropId);
  const items = [...drop.querySelectorAll("div:not(.group-label)")];
  if (!items.length) return;
  const current = drop.querySelector(".active");
  const idx = items.indexOf(current);
   
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.min(idx + 1, items.length - 1)].classList.add("active");
  }   else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (current) current.classList.remove("active");
    items[Math.max(idx - 1, 0)].classList.add("active");
  }   else if (e.key === "Enter") {
     
    if (current) {
      e.preventDefault();
      current.dispatchEvent(new MouseEvent("mousedown"));
    }
  }   else if (e.key === "Escape") {
    closeDrop(dropId);
    activeDropTeam = null;
  }
});
