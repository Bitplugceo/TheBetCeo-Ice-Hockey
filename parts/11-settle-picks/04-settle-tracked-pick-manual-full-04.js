/* PART of index.html. */
  trackerDebug("manual settle applied", {
    league: touchedPick?.league || "",
    eventId: touchedPick?.eventId || "",
    market: touchedPick?.marketKey || "",
    result: normalizedStatus,
    line: touchedPick?.line,
    retentionHours: TRACKER_SETTLED_VISIBLE_MS / (60 * 60 * 1000),
    bucket: "active_until_10h_after_settlement",
  });
   
  try {
    clearTrackerFollowupRefresh();
     
    if (g_trackerSaveTimer) {
      clearTimeout(g_trackerSaveTimer);
      g_trackerSaveTimer = null;
    }
    g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
  } catch (_sv) {}
   
  flushTrackerSave()
    .then(() => renderTrackedPicks())
    .catch((err) => {
      console.error("[IH Engine] manual settle background sync failed", err);
       
      trackerDebug("manual settle background sync failed — retry scheduled", {
        result: normalizedStatus,
        error: String(err?.message || err),
      });
      try { scheduleTrackerSave(3000); } catch (_rs) {}
    });
  return true;
}
