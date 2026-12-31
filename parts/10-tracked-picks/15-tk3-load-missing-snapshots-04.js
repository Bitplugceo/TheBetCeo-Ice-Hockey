/* PART of index.html. */
async function ihTk3FetchServerState(localState) {
  const manifest = await ihTk3GetManifest();
  if (!manifest) return null;
  const user = getTrackerUserKey();
  let cache = g_ihTk3Cache && g_ihTk3Cache.user === user ? g_ihTk3Cache : await ihTk3CacheRead();
  if (!cache) { cache = { user, manifestRev: 0, chunks: {} }; g_ihTk3Stats.fullDownloads++; }
  const ids = Object.keys(manifest.chunks || {});
  const need = ids.filter((id) => !cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev);
  const removed = Object.keys(cache.chunks).filter((id) => !manifest.chunks[id]);
  let changed = removed.length > 0;
  removed.forEach((id) => delete cache.chunks[id]);
   
  if (need.length) {
    const got = await ihTk3FetchChunks(need, manifest);
    need.forEach((id) => { cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }; });
    changed = true;
  }
  if (cache.manifestRev !== manifest.rev) { cache.manifestRev = manifest.rev; changed = true; }
  g_ihTk3Cache = cache;
if (changed) try { await ihTk3CacheWrite(cache); } catch (_full) { engineDebug("the copy of the server's picks could not be kept", { error: _full?.message || String(_full) }); }
const st = ihTk3CachedStateFrom(cache);
   
  const snapByKey = new Map();
   
[ AppState.tracker.state, localState ].forEach(s => {
if (!s) return;
[ ...s.archivedPicks || [], ...s.activePicks || [] ].forEach(p => {
const key = p && p.snapshot ? ihTk3Key(p) : "";
if (key) snapByKey.set(key, p.snapshot); });
  });
  const withSnap = (p) => { const s = snapByKey.get(ihTk3Key(p)); return s ? { ...p, snapshot: s } : p; };
  const ms = manifest.stats || {};
   
  const serverState = {
    activePicks: st.activePicks.map(withSnap),
    archivedPicks: st.archivedPicks.map(withSnap),
    stats: { total: ms.total || 0, settled: ms.settled || 0, wins: ms.wins || 0, losses: ms.losses || 0, pushes: ms.pushes || 0 },
    updatedAt: manifest.updatedAt || null,
  };
  setTimeout(() => { ihTk3LoadMissingSnapshots().catch(() => {}); }, 0);
  try { ihSyncRetryIfNeeded(); } catch (_phR) {}
  return { res: { ok: true, status: 200 }, data: { ok: true, state: serverState } };
}
 

 
 
async function ihTk3SeedFromCacheIfEmpty(localState) {
   
  try {
    const empty = !localState || ((localState.activePicks || []).length === 0 && (localState.archivedPicks || []).length === 0);
    if (!empty) return localState;
    const cache = await ihTk3CacheRead();
    if (!cache || !Object.keys(cache.chunks).length) return localState;
    g_ihTk3Cache = cache;
    g_ihTk3Stats.seededFromCache = true;
    const st = ihTk3CachedStateFrom(cache);
    return { ...(localState || createEmptyTrackerState()), activePicks: st.activePicks, archivedPicks: st.archivedPicks };
  } catch (_e) {
    return localState;
  }
}
 
 
