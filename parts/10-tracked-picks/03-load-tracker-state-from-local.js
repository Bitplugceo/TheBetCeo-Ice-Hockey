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
}
 
 
let g_ihTrackerSavedBody = "";
/* what this tab last read or wrote in the storage */
let g_trackerDiskSeen = null;
/* one short number for a long text */
function ihTrackerHash53(str) { let h1 = 3735928559, h2 = 1103547991; const t = String(str == null ? "" : str); for (let i = 0; i < t.length; i++) { const ch = t.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909); h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
const ihTrackerDiskMark = text => typeof text === "string" && text ? text.length + "|" + ihTrackerHash53(text) : "";
async function ihTrackerJoinOtherTab() {
const key = getTrackerLocalStateStableKey();
if (!key || g_trackerDiskSeen === null) return;
const text = await readAsyncStorage(key);
if (typeof text !== "string" || !text || ihTrackerDiskMark(text) === g_trackerDiskSeen) return;
let other = null;
try { other = JSON.parse(text); } catch (_e) { return; }
if (!other || typeof other !== "object") return;
AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, other));
g_trackerDiskSeen = ihTrackerDiskMark(text);
}
/* the picks as text, without the counter of the joins and the time; the same text as JSON.stringify gives, written in short pieces */
async function ihTrackerText(state) {
const parts = Object.keys(state).filter(k => k !== "vId" && k !== "updatedAt").map(k => {
const v = state[k];
return (k === "activePicks" || k === "archivedPicks") && Array.isArray(v) ? { k: k, list: v.slice() } : { k: k, text: JSON.stringify(v) };
});
for (const part of parts) {
if (!part.list) continue;
const out = [];
for (const p of part.list) {
if (window.ihBreath && window.ihBreath.due()) await window.ihBreath();
out.push(JSON.stringify(p) ?? "null");
}
part.text = "[" + out.join(",") + "]";
}
return "{" + parts.filter(x => x.text !== undefined).map(x => JSON.stringify(x.k) + ":" + x.text).join(",") + "}";
}
let g_ihFullSaveAt = 0;
async function _saveTrackerStateToLocalUnsafe() {
try {
    if (g_trackerReadUnsure) {
      const onDisk = await loadTrackerStateFromLocal();
      if (onDisk) AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, onDisk));
      if (g_trackerCanonicalReadUnsure) throw new Error("Local storage could not be read; the picks are kept and saved with the next try.");
}
const _breath = async () => { if (window.ihBreath) await window.ihBreath(); };
await ihTrackerJoinOtherTab();
await _breath();
/* Design: picks that are just as they were at the last full save are not sorted, counted and written again; every five minutes they are. */
if (g_ihTrackerSavedBody && Date.now() - g_ihFullSaveAt < 3e5 && Date.now() >= g_ihFullSaveAt) {
  if (g_ihTrackerSavedBody === getTrackerLocalStateStableKey() + await ihTrackerText(AppState.tracker.state)) return true;
  await _breath();
}
const reconciled = reconcileTrackerBucketConflicts(
      AppState.tracker.state.activePicks,
      AppState.tracker.state.archivedPicks,
    );
    AppState.tracker.state.activePicks = reconciled.activePicks;
    AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
    await _breath();
    rebuildTrackerStats();
    await _breath();
    const primaryKey = getTrackerLocalStateStableKey();
     
    if (!primaryKey) {
      throw new Error("Local storage write completely failed (no valid storage key).");
    }
    /* Design: An unchanged tracker is not written again. */
    const _vId = AppState.tracker.state.vId || 1, _stamp = AppState.tracker.state.updatedAt || null;
    const _body = await ihTrackerText(AppState.tracker.state);
    g_ihFullSaveAt = Date.now();
    if (g_ihTrackerSavedBody === primaryKey + _body) return true;
    const payload = _body.slice(0, -1) + ',"vId":' + JSON.stringify(_vId) + ',"updatedAt":' + JSON.stringify(_stamp) + "}";
    g_ihTrackerSavedBody = "";
    const writeResult = await writeAsyncStorage(primaryKey, payload);
     
    if (writeResult === false) {
      throw new Error("Local storage write completely failed (Quota Exceeded or Blocked).");
    }
    if (writeResult !== payload) throw new Error("Only a reduced copy could be stored.");
    const stored = await readAsyncStorage(primaryKey);
    const storedPayload = typeof stored === "string" ? stored : JSON.stringify(stored);
     
    if (!storedPayload || storedPayload !== writeResult) {
      throw new Error("Tracker persistence verification failed: read-back differs from the representation committed by storage.");
    }
    g_ihTrackerSavedBody = primaryKey + _body;
    g_trackerDiskSeen = ihTrackerDiskMark(payload);
    try { ihPersistMark("local", true, "", { picks: (AppState.tracker.state.activePicks || []).length + (AppState.tracker.state.archivedPicks || []).length }); } catch (_pm) {}
     
     
    try { storageAlarmSolved(); } catch (_al) {}
    return true;
  } catch (err) {
    console.error("[IH Engine] saveTrackerStateToLocal async failed", err);
    try { ihPersistMark("local", false, err && err.message || err); } catch (_pm) {}
    engineDebug("CRITICAL: Local storage failed. Data loss imminent.", String(err));
     
    triggerGlobalEngineAlert(
      "STORAGE FAILURE: Tracker data was not verified as saved. Ensure Private Browsing is off and storage is not full.",
    );
    const runBtn = document.getElementById("runBtn");
     
    if (runBtn) {
      runBtn.title = "⚠ Storage verification failed — data was not confirmed saved";
      runBtn.style.outline = "2px solid #d91f26";
    }
    throw err;
  }
}
 
let g_trackerLocalSaveQueued = null;
 
async function saveTrackerStateToLocal() {
   
   
  if (g_trackerLocalSaveQueued) return g_trackerLocalSaveQueued;
   
  const task = g_trackerLocalSaveChain.then(() => {
    g_trackerLocalSaveQueued = null;
    return _saveTrackerStateToLocalUnsafe();
  });
  g_trackerLocalSaveQueued = task;
  g_trackerLocalSaveChain = task.catch(() => {});
  return task;
}
 
function getTrackerHeaders(includeJson = false) {
  const headers = {};
   
  if (includeJson) {
    headers["Content-Type"] = "text/plain";
  }
  return headers;
}
 
let g_trackerState = {
  vId: 1,
  sId: window.__BETCEO_SESSION_ID,
  activePicks: [],
  archivedPicks: [],
  deletedSignatures: [],
  stats: {
    total: 0,
    settled: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
  },
  updatedAt: new Date().toISOString(),
  pickVarianceByMarket: {},
};
 
function defaultTrackerDerivedState() {
   
  return {
    totalPicks: 0,
    settledPicks: 0,
    profiles: {},
    environments: {},
    marketSides: {},
    teams: {},
    matchups: {},
    signalBoards: {
      profiles: [],
      environments: [],
      marketSides: [],
      teams: [],
      matchups: [],
    },
    computedAt: null,
  };
}

 
 
function ihPickModelVersion(p) {
  const v = String(p && (p.modelVersion || (p.snapshot && p.snapshot.modelVersion)) || "").trim();
  if (v && v !== "legacy") return v;
  return String(p && p.inputSource || "") === "ih-poisson-v1" ? "ih-poisson-v1" : v;
}
function normalizeModelVersion(version) {
  return String(version || "legacy").trim() || "legacy";
}
 
function getCurrentModelVersion() {
  return normalizeModelVersion(ENGINE_MODEL_VERSION);
}
