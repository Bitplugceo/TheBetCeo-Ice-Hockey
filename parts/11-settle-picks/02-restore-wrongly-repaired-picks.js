/* PART of index.html. */
 

function ihRestoreWronglyRepairedPicks(active, archived) {
  let n = 0;
   
  [active, archived].forEach((list) => (Array.isArray(list) ? list : []).forEach((p) => {
    const r = p && p.settleRepair;
    if (!r || r.restored || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
    const prev = String(r.previousStatus || "").toLowerCase();
    if (!["win", "loss", "push", "no_play_settled"].includes(prev) || r.previousScore == null) return;
    const probe = { ...p, resultStatus: prev, actualScore: r.previousScore };
    delete probe.gameScore;
    if (ihStoredScoreImplausible(probe)) return;  
    p.resultStatus = prev;
    p.engineResultStatus = prev;
    p.actualScore = r.previousScore;
    if (!p.settledAt) p.settledAt = r.at;
    p.settleRepair = { ...r, restored: new Date().toISOString() };
    n++;
  }));
  if (n) { try { trackerDebug("restored wrongly reset settled picks", { count: n }); } catch (_d) {} }
  return n;
}

 
 
function getLeagueRegulationPeriods(league) {
  return 3;
}
 
 

 
 

 

 
 
 
 
function ihRepairImplausibleSettledPicks(active, archived) {
  let n = 0;
  const now = new Date().toISOString();
   
  [active, archived].forEach((list) => (Array.isArray(list) ? list : []).forEach((p) => {
    if (!ihStoredScoreImplausible(p)) return;
    p.settleRepair = { at: now, previousStatus: p.resultStatus, previousScore: p.actualScore == null ? null : String(p.actualScore) };
    p.resultStatus = "pending";
    p.engineResultStatus = "pending";
    delete p.actualScore; delete p.settledAt; delete p.settlementSource; delete p.gameScore; delete p.scoreOrientation; delete p.settledVersion;
    p.updatedAt = now;
    n++;
  }));
  if (n) { try { trackerDebug("reset implausible settled picks to pending", { count: n }); } catch (_d) {} }
  return n;
}
