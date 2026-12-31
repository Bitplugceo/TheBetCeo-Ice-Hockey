/* PART of index.html. */
async function deleteTrackedPickBySignature(signature) {
  if (!signature) return false;
   
  const pools = [
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks];
  let pick = null;
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    pick = arr.find((p) => collectTrackedPickKeys(p).includes(signature));
    if (pick) break;
  }
  if (!pick) return false;
  const pickName = pick.predictionText || "this prediction";
  const matchName = `${pick.homeTeam && pick.homeTeam !== "—" && pick.homeTeam !== "NaN" ? pick.homeTeam : "A"} vs ${pick.awayTeam && pick.awayTeam !== "—" && pick.awayTeam !== "NaN" ? pick.awayTeam : "B"}`;
  const ok = await showTrackerDeleteConfirm(pickName, matchName);
  if (!ok) return false;
  g_trackerDeleteInFlight = true;
   
  try {
    applyTrackedPickDeletion(signature);
    if (typeof renderTrackedPicks === "function") renderTrackedPicks();
    await forceTrackerSaveNow();
    if (typeof renderTrackedPicks === "function") renderTrackedPicks();
    trackerDebug("tracked pick deleted permanently", { signature, pickName, matchName });
    return true;
  } catch (err) {
    console.error("[IH Engine] deleteTrackedPickBySignature failed", err);
    return false;
  } finally {
    g_trackerDeleteInFlight = false;
  }
}
 
/* the name of a pick inside a button: half letters are packed, an apostrophe too; what can not be read back is used as it is */
function ihSigEncode(s) { return encodeURIComponent(String(s == null ? "" : s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, m => "\uE000" + m.charCodeAt(0).toString(16) + "\uE001")).replace(/'/g, "%27"); }
function ihSigDecode(s) { try { return decodeURIComponent(String(s || "")).replace(/\uE000(d[89a-f][0-9a-f]{2})\uE001/g, (_m, h) => String.fromCharCode(parseInt(h, 16))); } catch (_e) { return String(s || ""); } }
function handleTrackedPicksActionClick(event) {
  const target = event?.target;
  if (!target) return;
  const deleteBtn = target.closest?.(".tracker-delete-pick-btn");
   
  if (deleteBtn) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    const encoded = deleteBtn.getAttribute("data-sig") || "";
    let sig = "";
     
    try {
      sig = encoded ? ihSigDecode(encoded) : "";
    } catch (decodeErr) {
      sig = encoded;
    }
     
    if (sig) {
       
      deleteTrackedPickBySignature(sig).catch((err) => {
        console.error("[IH Engine] delete click failed", err);
      });
    }
    return;
  }
  const dispToggle = target.closest?.(".tracker-disp-toggle");
   
  if (dispToggle) {
    const pid = dispToggle.dataset.pid || "";
    const encodedSettleSig = dispToggle.getAttribute("data-settle-sig") || "";
    let settleSig = "";
     
    try {
      settleSig = encodedSettleSig ? ihSigDecode(encodedSettleSig) : "";
    } catch (_decodeOpenSig) {
      settleSig = encodedSettleSig;
    }
     
    if (pid) {
      window.__ihTrackerOpenSettle = window.__ihTrackerOpenSettle || {};
      if (encodedSettleSig) window.__ihTrackerOpenSettle[encodedSettleSig] = true;
      dispToggle.style.display = "none";
      const actEl = document.getElementById("act-" + pid);
      if (actEl) actEl.style.display = "flex";
    }
    return;
  }
  const customBtn = target.closest?.(".tracker-custom-settle-btn");
   
  if (customBtn) {
    const encoded = customBtn.getAttribute("data-sig") || "";
    const sig = encoded ? ihSigDecode(encoded) : "";
    if (sig) settleTrackedPickManualFull(sig);
    return;
  }
  const settledEdit = target.closest?.(".tracker-settled-edit-btn");
   
