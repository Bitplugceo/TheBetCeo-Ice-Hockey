/* PART of index.html. */
window.ihRecordMarginReason = function ihRecordMarginReason(marketKey, noPlayReasons, decision) {
  const key = String(marketKey || "winner");
  const result = decision && typeof decision === "object" ? String(decision.pick || "NO PLAY") : String(decision || "NO PLAY");
  const reason = decision && typeof decision === "object" ? String(decision.reason || "") : "";
   
  if (noPlayReasons && typeof noPlayReasons === "object") {
     
    if (result === "NO PLAY") noPlayReasons[key] = reason || "margin pick did not clear eligibility";
    else delete noPlayReasons[key];
  }
  return result;
};

 
 
 

 
 
 

 
 
 
 
 
 
 
 
 
 
 


 

 
 
 

 
 

 
 
 

 
 
 
 
 
 
 
 
 
