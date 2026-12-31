/* PART of index.html. */
    ihPersistMark("push", !!(res.ok && data && data.ok), "HTTP " + res.status + " " + ((data && data.error) || ""));
    if (!res.ok || !data || !data.ok) {
      g_ihTk3Stats.lastError = "HTTP " + res.status + " " + ((data && data.error) || "");
      g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
      ihSetTrackerSyncError("server rejected the upload (HTTP " + res.status + ")");
      if (!isExit) ihScheduleSyncRetry(); else g_ihSyncRetryNeeded = true;
      return { ok: false };
    }
    const keptSet = new Set(data.kept || []);
    const prevRevs = {};
    Object.keys(data.chunks || {}).forEach((id) => { prevRevs[id] = cache.chunks[id] ? cache.chunks[id].rev : 0; });
    b.picks.forEach((it) => { if (!keptSet.has(it.key)) ihTk3ApplyAccepted(cache, it.lean, it.snap || (idx.get(it.key) && idx.get(it.key).hasSnap)); });
     
    if (body.deletes) {
      const dk = new Set(body.deletes.map((d) => String(d.key)));
      for (const id in cache.chunks) cache.chunks[id].picks = cache.chunks[id].picks.filter((p) => !dk.has(String(p.pickId)) && !dk.has(String(p.signature)));
      ihTk3WriteDeleteQueue(ihTk3ReadDeleteQueue().filter((d) => !dk.has(String(d.key))));
    }
     
     
     
    Object.entries(data.chunks || {}).forEach(([id, rev]) => {
       
      if ((prevRevs[id] || 0) + 1 === rev) { if (cache.chunks[id]) cache.chunks[id].rev = rev; }
      else refetch.add(id);
    });
    keptSet.forEach((k) => { const s = idx.get(k); if (s) refetch.add(s.chunk); });
    for (const id in cache.chunks) if (!cache.chunks[id].picks.length && !(data.manifest && data.manifest.chunks && data.manifest.chunks[id])) delete cache.chunks[id];
     
    if (data.manifest && data.manifest.v === 3) {
      g_ihTk3Manifest = data.manifest;
      g_ihTk3ServerTomb = new Set((data.manifest.tomb || []).map(String));
      cache.manifestRev = data.manifest.rev;
    }
  }
  const m = g_ihTk3Manifest;
  const ids = [...refetch].filter((id) => m.chunks[id]);
  [...refetch].filter((id) => !m.chunks[id]).forEach((id) => delete cache.chunks[id]);
   
  if (ids.length && !isExit) {
     
    try {
      const got = await ihTk3FetchChunks(ids, m);
      ids.forEach((id) => { cache.chunks[id] = { rev: m.chunks[id].rev, picks: got[id] }; });
    } catch (_rf) { ids.forEach((id) => { if (cache.chunks[id]) cache.chunks[id].rev = -1; }); }
  }   else if (ids.length) {
    ids.forEach((id) => { if (cache.chunks[id]) cache.chunks[id].rev = -1; });  
  }
  await ihTk3CacheWrite(cache);
  return { ok: true, delta: items.length, retryNeeded: _skippedOversized || runBatches.length < batches.length };
}
