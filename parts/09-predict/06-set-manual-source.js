/* PART of index.html. */
 
function normalizeDashes(str) {
  return String(str ?? "").replace(/[\u2013\u2014\u2212]/g, "-");
}

 
 

 

 
 

 
 
function resetResultsTable() {
  const t = document.getElementById("results");
  if (!t) return;
   
  t.innerHTML =
    "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
  t.style.display = "none";
}

 
 
function invalidateFetchedAudit() {
  setFetchAuditIssues([]);
  resetResultsTable();
  acknowledgeGlobalEngineAlert();
}
 
function setStatusText(msg, type = "") {
  const el = document.getElementById("fetchStatus");
  if (!el) return;
  el.className = type || "";
  el.textContent = msg || "";
}
 
function setStatusHTML(html, type = "") {
  const el = document.getElementById("fetchStatus");
  if (!el) return;
  el.className = type || "";
  el.innerHTML = html || "";
}
 
 
 
function unlockFetchBtn() {
  validateFetchSection();
}

 
 
function setManualSource(side, bucket) {
   
  if (bucket) {
    g_fetchMeta[side][bucket] = { source: "manual", venueReliable: true };
  }   else {
     
    g_fetchMeta[side] = {
      ft: { source: "manual", venueReliable: true },
      h1: { source: "manual", venueReliable: true },
    };
  }
}
