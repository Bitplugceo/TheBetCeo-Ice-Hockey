/* PART of index.html. */

 
 
async function purgeZombieTrackerStorageKeys(keepKey) {
  const keys = getTrackerLocalStateCandidateKeys().filter((k) => k && k !== keepKey);
  if (!keys.length) return { purged: 0 };
  let purged = 0;
   
  try {
     
    await Promise.all(
      keys.map((key) =>
        _ihIdbTx(
          "readwrite",
          (store) => {
            const q = store.getKey(key);
            q.onsuccess = () => { if (q.result === undefined) return; store.delete(key); purged++; };
            return null;
          },
          4000,
        ).catch(() => {}),
      ),
    );
  } catch (_dbErr) {
     
    engineDebug("purgeZombieTrackerStorageKeys: IndexedDB purge failed", {
      error: _dbErr?.message || String(_dbErr),
    });
  }
   
  keys.forEach((key) => {
     
    try {
       
      if (localStorage.getItem(key) !== null) {
        localStorage.removeItem(key);
        purged++;
      }
    } catch (_lsErr) {}
  });
   
  if (purged > 0) {
    engineDebug("Zombie tracker storage keys purged", { purged, keys });
  }
  return { purged };
}
