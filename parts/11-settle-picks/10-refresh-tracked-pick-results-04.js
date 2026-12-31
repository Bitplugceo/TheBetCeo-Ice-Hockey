/* PART of index.html. */
        if (g_settlementDebugLog.size > 200) {
           
          const keysToDelete = [...g_settlementDebugLog.keys()].slice(
            0,
            g_settlementDebugLog.size - 150,
          );
          keysToDelete.forEach((k) => g_settlementDebugLog.delete(k));
        }
      });
    }
    const archivedChanged = archiveExpiredTrackedPicks();
     
    if (changed || archivedChanged) {
      g_trackerState.updatedAt = new Date().toISOString();
      rebuildTrackerStats();
      await forceTrackerSaveNow(changedPicks);
       
      renderTrackedPicks();
    }
  } catch (err) {
    console.error("[IH Engine] refresh failed", err);
  }
}
