/* PART of index.html. */
 

 

 
function hideTrackerDeleteConfirm(result) {
  const overlay = document.getElementById("trackerDeleteConfirm");
   
  if (overlay) {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
  }
  g_trackerIgnoreBackdropUntil = Date.now() + 700;
  const resolver = g_trackerDeleteConfirmResolver;
  g_trackerDeleteConfirmResolver = null;
  if (typeof resolver === "function") resolver(!!result);
}
 
function showTrackerDeleteConfirm(pickName, matchName) {
   
  return new Promise((resolve) => {
    const overlay = document.getElementById("trackerDeleteConfirm");
    const textEl = document.getElementById("trackerDeleteConfirmText");
    const msg = `Are you sure you want to permanently delete "${pickName}" for ${matchName}?`;
     
    if (!overlay || !textEl) {
      const ok = window.confirm(msg);
      g_trackerIgnoreBackdropUntil = Date.now() + 700;
      resolve(ok);
      return;
    }
     
    if (typeof g_trackerDeleteConfirmResolver === "function") {
      g_trackerDeleteConfirmResolver(false);
    }
    g_trackerDeleteConfirmResolver = resolve;
    textEl.textContent = msg;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    g_trackerIgnoreBackdropUntil = Date.now() + 86400000;
  });
}
 
function applyTrackedPickDeletion(signature) {
   
  const pools = [
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks];
  let pick = null;
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    pick = arr.find((p) => collectTrackedPickKeys(p).includes(signature));
    if (pick) break;
  }
  const keys = collectTrackedPickKeys(pick, signature);
  lockDeletedPickKeys(keys);
  ihTk3QueueDelete(pick, keys);
  const deleted = AppState.tracker.state.deletedSignatures || [];
   
  AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(
    (p) => !isPickDeleted(p, deleted),
  );
   
  AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(
    (p) => !isPickDeleted(p, deleted),
  );
  AppState.tracker.state.updatedAt = new Date().toISOString();
  rebuildTrackerStats();
  return { pick, keys };
}
 
