/* PART of index.html. */
       
       
      const mergedState = mergeTrackerStates(
        AppState.tracker.state && !isTrackerStateMeaningfullyEmpty(AppState.tracker.state)
          ? AppState.tracker.state
          : localState || {},
        serverState,
      );
      normalizeTrackerState(mergedState);
      await saveTrackerStateToLocal();
       
      trackerDebug("hydrate merged state", {
        active: getTrackerActivePickCount(mergedState),
        archived: getTrackerArchivedPickCount(mergedState),
        pending: getPendingActivePickCount(mergedState),
        settled: Number(mergedState?.stats?.settled || 0),
      });
      const localPendingActive = getPendingActivePickCount(localState);
      const serverPendingActive = getPendingActivePickCount(serverState);
      const mergedPendingActive = getPendingActivePickCount(mergedState);
      const serverActiveCount = getTrackerActivePickCount(serverState);
      const mergedActiveCount = getTrackerActivePickCount(mergedState);
      const localArchivedCount = getTrackerArchivedPickCount(localState);
      const serverArchivedCount = getTrackerArchivedPickCount(serverState);
      const mergedArchivedCount = getTrackerArchivedPickCount(mergedState);
      const localSettledCount = Number(localState?.stats?.settled || 0);
      const serverSettledCount = Number(serverState?.stats?.settled || 0);
      const mergedSettledCount = Number(mergedState?.stats?.settled || 0);
      const localWins = Number(localState?.stats?.wins || 0);
      const serverWins = Number(serverState?.stats?.wins || 0);
      const mergedWins = Number(mergedState?.stats?.wins || 0);
      const localLosses = Number(localState?.stats?.losses || 0);
      const serverLosses = Number(serverState?.stats?.losses || 0);
      const mergedLosses = Number(mergedState?.stats?.losses || 0);
      const localPushes = Number(localState?.stats?.pushes || 0);
      const serverPushes = Number(serverState?.stats?.pushes || 0);
      const mergedPushes = Number(mergedState?.stats?.pushes || 0);
       
      const settledSign = (s) => [...(s && s.activePicks || []), ...(s && s.archivedPicks || [])].filter(isTrackedPickSettled).map((p) => (p.pickId || makeTrackedSignature(p)) + ":" + String(p.resultStatus || "").toLowerCase() + ":" + (p.settledAt || "") + ":" + (p.actualScore == null ? "" : p.actualScore)).sort().join("|");
      const pickChanged = !g_trackerServerArchiveStripped && serverHasState && settledSign(mergedState) !== settledSign(serverState);
      const shouldPushMerged = pickChanged ||
        mergedPendingActive < serverPendingActive ||
        localPendingActive < serverPendingActive ||
        mergedActiveCount > serverActiveCount ||
        (!g_trackerServerArchiveStripped && localArchivedCount > serverArchivedCount) ||
        (!g_trackerServerArchiveStripped && mergedArchivedCount > serverArchivedCount) ||
        localSettledCount > serverSettledCount ||
        mergedSettledCount > serverSettledCount ||
        localWins > serverWins ||
        mergedWins > serverWins ||
        localLosses > serverLosses ||
        mergedLosses > serverLosses ||
        localPushes > serverPushes ||
        mergedPushes > serverPushes ||
        (hadLocalState && !serverHasState);
       
      if (shouldPushMerged) {
         
        try {
          g_trackerState.updatedAt = new Date().toISOString();
          const hydrateSnapshot = JSON.parse(JSON.stringify(g_trackerState));
          const pushed = await pushTrackerStateToServer(hydrateSnapshot);
           
          if (pushed?.ok && pushed?.state) {
            const hydrateMerged = mergeTrackerStates(AppState.tracker.state, pushed.state);
            normalizeTrackerState(hydrateMerged);
            await saveTrackerStateToLocal();
          }
        } catch (pushErr) {
          console.error("[IH Engine] hydrateTrackedPicks merge push failed", pushErr);
        }
      }
      g_ihHydrateGood = true;
      return g_trackerState;
    } catch (err) {
      g_ihHydrateMiss = true;
      console.error("[IH Engine] hydrateTrackedPicks failed", err);
       
      if (hadLocalState) {
        return g_trackerState;
      }
      const emptyState = createEmptyTrackerState();
      g_trackerState = emptyState;
      return emptyState;
    } finally {
      /* a fault while the list is drawn must not keep the old, failed try */
      try { archiveExpiredTrackedPicks(); renderTrackedPicks(); } catch (_dr) { engineDebug("hydrateTrackedPicks: the list could not be drawn", String(_dr && _dr.message || _dr)); }
      g_trackerHydratePromise = null;
    }
  })();
  return g_trackerHydratePromise;
}
 
