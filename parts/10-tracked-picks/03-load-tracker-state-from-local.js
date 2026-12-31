/* PART of index.html. */

 
 
let g_zombiePurgeRanThisSession = false, g_trackerReadUnsure = false, g_trackerCanonicalReadUnsure = false;

 
 
async function loadTrackerStateFromLocal() {
   
  try {
    const keys = getTrackerLocalStateCandidateKeys();
    const candidates = [];
    /* Design: a read that fails twice is not an empty list. The save then puts this copy together with the stored one first. */
    let _readFailed = false;
    const _failedKeys = new Set();
    const _read = (k) => _ihIdbTx("readonly", (store) => store.get(k), 4000);
    const _raws = await Promise.all(keys.map((k) => _read(k).catch(() => _read(k)).catch(() => { _readFailed = true; _failedKeys.add(k); })));
    g_trackerReadUnsure = _readFailed;
if (!_readFailed) g_trackerDiskSeen = ihTrackerDiskMark(_raws[0]);
    g_trackerCanonicalReadUnsure = _failedKeys.has(getTrackerLocalStateStableKey());
     
    for (let _ki = 0; _ki < keys.length; _ki++) {
      const key = keys[_ki];
      const raw = _raws[_ki];
      if (!raw) continue;
      let parsed;
       
      try {
        parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      } catch (parseErr) {
         
        engineDebug("loadTrackerStateFromLocal: corrupt key skipped", {
          key,
          error: parseErr.message,
        });
        continue;
      }
      if (!parsed || typeof parsed !== "object") continue;
      candidates.push({ key, state: parsed });
    }
    /* Design: picks saved in the small storage while the large one was down come back into the list. */
    keys.forEach((k) => {
      try { const kept = JSON.parse(localStorage.getItem(k) || "null"); if (kept && typeof kept === "object") candidates.push({ key: k + "#ls", state: kept }); } catch (_l) {}
    });
    if (!candidates.length) return null;
    const deletedUnion = unionDeletedSignaturesAcrossCandidates(candidates.map((c) => c.state));
    let best = null;
     
    for (const c of candidates) {
      const cleaned = stripDeletedFromCandidate(c.state, deletedUnion);
       
      if (!best || isBetterTrackerStateCandidate(cleaned, best.state)) {
        best = { key: c.key, state: cleaned };
      }
    }

    let _trackerMerged = false;
    if (best && best.state && typeof best.state === "object") {
      const _sg = (p) => String((p && p.signature) || "");
      const _seen = new Set();
      ["activePicks", "archivedPicks"].forEach((l) => (Array.isArray(best.state[l]) ? best.state[l] : []).forEach((p) => { const k = _sg(p); if (k) _seen.add(k); }));
      candidates.forEach((c) => {
        if (c.key === best.key) return;
        const st = stripDeletedFromCandidate(c.state, deletedUnion);
        ["activePicks", "archivedPicks"].forEach((l) => (Array.isArray(st && st[l]) ? st[l] : []).forEach((p) => {
          const k = _sg(p);
          if (k && !_seen.has(k)) {
            _seen.add(k);
            if (!Array.isArray(best.state[l])) best.state[l] = [];
            best.state[l].push(p);
            _trackerMerged = true;
          }
        }));
      });
    }
    const canonicalKey = getTrackerLocalStateStableKey();
     
     
    let _canonOk = true;
     
    if (best && canonicalKey && !g_trackerCanonicalReadUnsure && (best.key !== canonicalKey || _trackerMerged || candidates.length > 1)) {
       
      try {
        const _text = JSON.stringify(best.state);
_canonOk = await writeAsyncStorage(canonicalKey, _text) === _text;
if (_canonOk) g_trackerDiskSeen = ihTrackerDiskMark(_text);
      } catch (_cw) {
        _canonOk = false;
      }
    }
     
    if (_canonOk && !g_trackerReadUnsure && !g_zombiePurgeRanThisSession) {
      g_zombiePurgeRanThisSession = true;  
      purgeZombieTrackerStorageKeys(canonicalKey).catch(() => {});
    }
    return best ? best.state : null;
  } catch (err) {
    engineDebug("WATCHDOG: Local load failed, using empty state", err);
    return null;
  }
