/* PART of index.html. */
 
function resolvePredictionAsOf(explicit, contextData) {
  if (explicit != null && explicit !== "") return explicit;
   
  try {
     
    if (contextData) {
      const fm = contextData.fixtureMeta || {};
       
      const v =
        contextData.predictionDate ||
        fm.predictionDate ||
        contextData.asOf ||
        fm.asOf ||
        fm.startTime ||
        fm.tipoff ||
        fm.gameDateTime ||
        fm.eventDate ||
        contextData.eventDate ||
        fm.date ||
        null;
      if (v) return v;
    }
  } catch (_e) {}
   
  try {
     
    if (typeof AppState !== "undefined") {
      const m = AppState.meta || (AppState.context && AppState.context.meta) || {};
      if (m.predictionDate || m.asOf || m.eventDate) return m.predictionDate || m.asOf || m.eventDate;
      if (AppState.eventDate) return AppState.eventDate;
    }
  } catch (_e2) {}
  return null;
}
 

 
 


 


 

 

 
 
 
 

 

 
 

 
 

 
 
 

 

 

 
 
 

 

 

 

 
 

 
 

 
 

 
 





 
 

 
 

 
 
 
function getConfidenceClass(conf) {
  const grade = typeof ihNormalizeGradeLabel === "function" ? ihNormalizeGradeLabel(conf) : String(conf || "").trim().toUpperCase();
  if (grade === "A") return "conf-a";
  if (grade === "B") return "conf-b";
  if (grade === "C") return "conf-c";
  return "conf-none";
}

 
 

 
 

 

 
 
 
 

 

 
 
 

 
 
 
 

 

 
 
 

 
 
 

 
 
 

 
 





 
 
 

 
 

 
 
 

 
 

 


 
 
 


 
 
 

 
 

 
 
 

 

 
 

 
 

 
 

 

 
 


 
 

 

 
 

 
 
 

 

 
 



 

 

 
 

 
 
try { localStorage.removeItem("ih_team_memory_backfill_v1"); } catch (_tmb) {}
