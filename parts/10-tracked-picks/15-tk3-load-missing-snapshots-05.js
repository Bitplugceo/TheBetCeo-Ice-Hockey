/* PART of index.html. */
async function ihTk3LoadMissingSnapshots() {
  if (g_ihTk3SnapLoading) return g_ihTk3SnapLoading;
   
  g_ihTk3SnapLoading = (async () => {
    const m = g_ihTk3Manifest;
    if (!m || !m.snaps) return 0;
    const st = AppState.tracker.state || {};
    const all = [...(st.activePicks || []), ...(st.archivedPicks || [])];
    const missing = all.filter((p) => p && !p.snapshot && p._hasSnap);
    const days = [...new Set(missing.map(ihTk3Day))].filter((d) => m.snaps[d]);
    const cacheRec = await ihTk3SnapCacheRead();
    const packs = {};
    const toFetch = [];
     
    days.forEach((d) => {
      const c = cacheRec.days[d];
       
      if (c && c.rev === m.snaps[d].rev && typeof c.text === "string") {
        try { packs[d] = JSON.parse(c.text); return; } catch (_p) {}
      }
      toFetch.push(d);
    });
    let cacheDirty = false;
     
    for (const b of ihTk3Budget(toFetch, (d) => m.snaps[d].b, IH_TK3_SNAP_BUNDLE_BYTES)) {
      g_ihTk3Stats.snapRequests++;
      const { res, data } = await fetchTrackerJson(IH_TK3_BASE + "/snaps?days=" + encodeURIComponent(b.join(",")), { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) });
      if (!res.ok || !data || !data.snaps) break;
      b.forEach((d) => { packs[d] = data.snaps[d] || {}; cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(packs[d]) }; cacheDirty = true; });
    }
    Object.keys(cacheRec.days).forEach(d => {
    if (days.indexOf(d) >= 0) return;
    delete cacheRec.days[d];
    cacheDirty = true;
    });
    if (cacheDirty) await ihTk3SnapCacheWrite(cacheRec);
    let n = 0;
    const live = AppState.tracker.state || {};
     
    [...(live.activePicks || []), ...(live.archivedPicks || [])].forEach((p) => {
      if (!p || p.snapshot || !p._hasSnap) return;
      const pk = packs[ihTk3Day(p)];
      const s = pk && pk[ihTk3Key(p)];
      if (s) { p.snapshot = s; n++; }
    });
    g_ihTk3Stats.snapsAttached += n;
    if (n) { try { await saveTrackerStateToLocal();
} catch (_s) { if (typeof trackerDebug === "function") trackerDebug("swallowed: saveTrackerLocal", { error: String(_s && _s.message || _s).slice(0, 200) }); }
}
    return n;
  })();
  try { return await g_ihTk3SnapLoading; } finally { g_ihTk3SnapLoading = null; }
}
 
 
function ihTk3DeleteQueueKey() { return "ih_tk3_delq:" + getTrackerUserKey(); }
 
function ihTk3ReadDeleteQueue() { try { const q = JSON.parse(localStorage.getItem(ihTk3DeleteQueueKey()) || "[]"); return Array.isArray(q) ? q : []; } catch (_e) { return []; } }
 
function ihTk3WriteDeleteQueue(q) { try { localStorage.setItem(ihTk3DeleteQueueKey(), JSON.stringify(q.slice(-5000))); } catch (_e) {} }
 
function ihTk3QueueDelete(pick, keys) {
   
  try {
    if (pick && ihIsPermaDeletedPick(pick)) return;  
    const day = pick ? ihTk3Day(pick) : null;
    const want = pick ? [pick.pickId, pick.signature] : keys || [];
    const q = ihTk3ReadDeleteQueue();
     
    want.filter(Boolean).map(String).forEach((k) => {
      if (IH_PERMA_DELETED_PICK_IDS.has(k)) return;
      const was = q.find((e) => e.key === k);
      if (was) { if (!was.day && day) was.day = day; } else q.push(day ? { key: k, day } : { key: k });
    });
    ihTk3WriteDeleteQueue(q);
  } catch (_e) {}
}
 
function ihTk3ServerIndex(only) {
  const idx = new Map();
  const cache = g_ihTk3Cache;
  if (!cache) return idx;
   
  for (const id in cache.chunks) {
    if (only !== undefined && id !== only) continue;
    const c = cache.chunks[id];
    let memo = g_ihTk3HashMemo.get(id);
     
    if (!memo || memo.rev !== c.rev || memo.n !== c.picks.length) {
      const map = new Map();
      c.picks.forEach((p) => map.set(ihTk3Key(p), { hash: ihTk3PickHash(p), hasSnap: !!p._hasSnap, chunk: id }));
      memo = { rev: c.rev, n: c.picks.length, map };
      g_ihTk3HashMemo.set(id, memo);
    }
    memo.map.forEach((v, k) => idx.set(k, v));
  }
  return idx;
}
