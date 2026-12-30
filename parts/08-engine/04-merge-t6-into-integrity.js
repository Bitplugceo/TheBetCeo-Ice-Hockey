/* PART of index.html. */
 
 

 
 
function forcePickNoPlayWithNote(pickRow, noteText) {
  if (!pickRow) return pickRow;
  pickRow.pick = "NO PLAY";
  pickRow.displayPick = "NO PLAY";
  pickRow.bufferedPickText = "NO PLAY";
  pickRow.predictionText = "NO PLAY";
  pickRow.confidence = null; pickRow.confidenceGrade = null; pickRow.confidenceDisplay = null;
  pickRow.isLock = false;
  pickRow.lockRestricted = true;
  const reason = String(noteText || pickRow.noPlayReason || pickRow.whyPick || "").trim();
   
  if (reason) {
    pickRow.noPlayReason = reason;
    pickRow.whyPick = reason;
  }
  if (pickRow.note) pickRow.noteBeforeNoPlay = pickRow.note;
  pickRow.note = null;
  pickRow.intelligenceNote = null;
  pickRow.reconNote = null;
  return pickRow;
}
 

 
 
 
 

 
 

 
 

 

 
 
 

 
 






 

 
 

function ihMergeT6IntoIntegrity(picks) {
  if (!Array.isArray(picks)) return picks;
   
  picks.forEach((p) => {
     
    try {
      if (!p || !Array.isArray(p.crossMarketSignals) || !p.crossMarketSignals.length) return;
      const sigs = p.crossMarketSignals;
      const txt = String(p.pick || p.blockedPick || "").toUpperCase();
      const side = txt.startsWith("UNDER") ? "UNDER" : txt.startsWith("OVER") ? "OVER" : (txt === "HOME" || txt === "AWAY" ? txt : "");
      const mi = p.marketIntegrity || { status: "CLEAR", side, signals: [], baitAligned: false };
      mi.signals = (mi.signals || []).concat(sigs.filter((x) => !(mi.signals || []).some((y) => y.id === "T6" && y.note === x.note)));
      const hasBlock = sigs.some((x) => x.level === "BLOCK");
       
      if (hasBlock) mi.status = "BLOCK";
      else if (mi.status === "CLEAR") mi.status = "WARNING";
      p.marketIntegrity = mi;
       
      if (hasBlock && p.pick && p.pick !== "NO PLAY" && p.pick !== "—" && p.pick !== "NaN") {
        p.blockedPick = p.pick;
        forcePickNoPlayWithNote(p, "TRAP BLOCK: " + sigs.filter((x) => x.level === "BLOCK").map((x) => x.note).join("; "));
      }
    } catch (_e) {}
  });
  return picks;
}
