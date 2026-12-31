/* PART of index.html. */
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
 
 
