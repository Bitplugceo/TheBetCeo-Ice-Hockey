/* PART of index.html. */

    stateToPush = {
      ...stateToPush,
      activePicks: (stateToPush.activePicks || []).filter((p) => !ihIsPermaDeletedPick(p)),
      archivedPicks: (stateToPush.archivedPicks || []).filter((p) => !ihIsPermaDeletedPick(p)),
      deletedSignatures: (Array.isArray(stateToPush.deletedSignatures) ? stateToPush.deletedSignatures : []).filter(
        (k) => !IH_PERMA_DELETED_PICK_IDS.has(String(k)),
      ),
    };
    let payload;
     
    try {
      payload = JSON.stringify(stateToPush);
    } catch (serializeErr) {
       
      trackerDebug("pushTrackerStateToServer: serialization failed — skipping push", {
        error: serializeErr.message,
      });
      return { ok: false };
    }
     
    const { res, data } = await fetchTrackerJson(TRACKER_API_URL, {
      method: "POST",
      body: payload,
      headers: getTrackerHeaders(true),
      keepalive: !!isExit,
    });
     
    ihPersistMark("push", !!res.ok, "HTTP " + res.status);
    if (!res.ok) {
      if (res.status === 409) g_ihTk3Mode = null;
      if (!isExit) ihScheduleSyncRetry(); else g_ihSyncRetryNeeded = true;
      trackerDebug("Cloudflare push rejected: " + res.status + " — local copy preserved");
      g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
      ihSetTrackerSyncError("server rejected the upload (HTTP " + res.status + ")");
      return { ok: false };
    }
    g_trackerSaveFailureCount = 0;
    const _stripped = isExit && ((stateToPush.archivedPicks || []).length < (state.archivedPicks || []).filter((p) => !ihIsPermaDeletedPick(p)).length || (stateToPush.activePicks || []).length < (state.activePicks || []).filter((p) => !ihIsPermaDeletedPick(p)).length || (stateToPush.deletedSignatures || []).length < (state.deletedSignatures || []).filter((k) => !IH_PERMA_DELETED_PICK_IDS.has(String(k))).length);
    ihSetTrackerSyncError(null);
    if (_stripped) ihScheduleSyncRetry();
    g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
    return { ok: true, state: data?.state };
  } catch (err) {
    const errMsg = String(err?.message || err).toLowerCase();
     
    const isNetworkError =
      errMsg.includes("load failed") ||
      errMsg.includes("fetch") ||
      errMsg.includes("networkerror") ||
      errMsg.includes("aborted") ||
      errMsg.includes("timeout");
    g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
    try { ihPersistMark("push", false, err && err.message || err); } catch (_pm) {}
     
    if (!isExit && g_trackerSaveFailureCount <= 2 && !isNetworkError) {
      const delay = Math.min(1500 * Math.pow(2, g_trackerSaveFailureCount), 20000);
       
      setTimeout(() => {
        flushTrackerSave().catch(() => {});
      }, delay);
    }
     
    if (!isNetworkError) {
       
      trackerDebug("flush save failed — local copy preserved", {
        error: err?.message || String(err),
      });
    }

    if (isExit) { g_ihSyncRetryNeeded = true; return { ok: false }; }
    ihSetTrackerSyncError(isNetworkError ? "offline / network error — will retry" : "upload failed: " + String(err?.message || err).slice(0, 80));
    if (isNetworkError) ihScheduleSyncRetry();
    return { ok: false };
  } finally {
    g_trackerSaveInFlight = false;
    renderTrackerAnalytics();
  }
}
 
