/* PART of index.html. */
 

 
 

 

 
 
function openSection(id) {
  const el = document.getElementById(id);
  if (!el || el.classList.contains("locked")) return;
  el.classList.remove("collapsed");
}
 
function closeSection(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("collapsed");
}
 
function lockSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("locked");
  if (id !== "marketSection") el.classList.add("collapsed");
}
 
function unlockSection(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("locked");
}

 
 
function accordionOpen(id, keepMarketOpen = false) {
   
  [
    "leagueSection",
    "espnSection",
    "marketSection",
    "teamASection",
    "teamBSection",
    "h2hSection"].forEach((sectionId) => {
     
    if (sectionId !== id && !(keepMarketOpen && sectionId === "marketSection")) {
      closeSection(sectionId);
    }
  });
  openSection(id);
}
 
function lockFrom(startId) {
  const order = ["espnSection", "marketSection", "teamASection", "teamBSection", "h2hSection"];
  let locking = false;
   
  order.forEach((id) => {
    if (id === startId) locking = true;
    if (locking) lockSection(id);
  });
}

 
 
function parseMarketLine(val) {
  const meta = parseMarketRangeMeta(val);
   
   
  if (!meta || meta.invalid) return null;
  if (!Number.isFinite(meta.mid) || meta.mid <= 0) return null;
/* LOCKED NOTE #25: chosen by the owner, see LOCKED-NOTES.md. */
  return meta.isRange ? Math.round(meta.mid * 2) / 2 : meta.mid; /* a range, however wide, counts with its middle, to the half */
}
 

 
 
