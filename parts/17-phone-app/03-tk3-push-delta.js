/* PART of index.html. */
 
 
function ihTk3ApplyAccepted(cache, lean, hadSnap) {
  const key = ihTk3Key(lean);
const day = ihTk3Day(lean);
[ "a:" + day, "r:" + day ].forEach(id => {
g_ihTk3HashMemo.delete(id);
const c = cache.chunks[id];
    if (c) c.picks = c.picks.filter((p) => ihTk3Key(p) !== key);
  });
  const id = (ihTk3IsSettled(lean) ? "r:" : "a:") + day;
  if (!cache.chunks[id]) cache.chunks[id] = { rev: 0, picks: [] };
  cache.chunks[id].picks.push(hadSnap ? { ...lean, _hasSnap: true } : lean);
}
 
async function ihTk3PushDelta(state, isExit) {
  if (g_ihTk3Mode !== "v3" || !g_ihTk3Cache || !g_ihTk3Manifest) return null;
  const cache = g_ihTk3Cache;
  /* Design: each pick is compared with the server's copy; that is done in short pieces, except when the page is being left. */
  const _breath = async () => { if (!isExit && typeof window !== "undefined" && window.ihBreath && window.ihBreath.due()) await window.ihBreath(); };
  if (!isExit) for (const id in cache.chunks) { await _breath(); ihTk3ServerIndex(id); }
  const idx = ihTk3ServerIndex();
  const deletedList = Array.isArray(state.deletedSignatures) ? state.deletedSignatures : [];
  const items = [];
  const byteLength = (v) => { const t = JSON.stringify(v); try { return new TextEncoder().encode(t).length; } catch (_e) { return t.length * 3; } }; /* the limits of the server are bytes, not letters */
  const _compare = (p) => {
    if (!p || ihIsPermaDeletedPick(p) || ihTk3IsTomb(p) || isPickDeleted(p, deletedList)) return;
    const key = ihTk3Key(p);
    if (!key) return;
    const lean = ihTk3LeanForUpload(p);
    const srv = idx.get(key);
    const hash = ihTk3PickHash(p);
    const same = !!srv && srv.hash === hash;
    const itemLimit = (isExit ? 58 * 1024 : IH_TK3_DELTA_BYTES) - 512; /* one pick must fit into one parcel */
    const sendSnap = !isExit && !!p.snapshot && !(srv && srv.hasSnap);
    if (same && !sendSnap) return;
    const body = sendSnap ? { ...lean, snapshot: p.snapshot } : lean;
    let size = byteLength(body);
    let payload = body;
    if (size > itemLimit) { if (same) return; /* its details do not fit into one parcel; the rest is there already */ payload = lean; size = byteLength(lean); }
    items.push({ key, day: ihTk3Day(p), lean, payload, size, snap: payload !== lean });
  };
  for (const p of [...(state.activePicks || []), ...(state.archivedPicks || [])]) { await _breath(); _compare(p); }

  const deletes = ihTk3ReadDeleteQueue().filter((d) => d && d.key && !IH_PERMA_DELETED_PICK_IDS.has(String(d.key)));
  if (!items.length && !deletes.length) return { ok: true, delta: 0 };
  items.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  let _skippedOversized = false;
  /* a pick that is bigger than a whole parcel stays here and is told, it never stands in the way of the others */
  { const _fit = items.filter((it) => it.size + 200 <= (isExit ? 58 * 1024 : IH_TK3_DELTA_BYTES)); _skippedOversized = _fit.length !== items.length; if (_skippedOversized && !isExit) engineDebug("A pick is too big to be sent", { picks: items.length - _fit.length }); items.length = 0; items.push(..._fit); }
  const chunkBytes = (day) => ["a:" + day, "r:" + day].reduce((s, id) => s + ((g_ihTk3Manifest.chunks[id] && g_ihTk3Manifest.chunks[id].b) || 0), 0);
  const batches = [];
  let cur = null;
  const limit = isExit ? 58 * 1024 : IH_TK3_DELTA_BYTES;
   
  items.forEach((it) => {
    const newDay = cur && !cur.days.has(it.day);
     
    if (!cur || cur.picks.length >= IH_TK3_DELTA_MAX_PICKS || (cur.picks.length && cur.bytes + it.size > limit) ||
        (newDay && (cur.days.size >= IH_TK3_DELTA_MAX_DAYS || cur.cbytes + chunkBytes(it.day) > IH_TK3_DELTA_CHUNK_BYTES))) {
      cur = { picks: [], days: new Set(), bytes: 200, cbytes: 0 };
      batches.push(cur);
    }
    if (!cur.days.has(it.day)) { cur.days.add(it.day); cur.cbytes += chunkBytes(it.day); }
    cur.picks.push(it);
    cur.bytes += it.size + 1;
  });
  if (!batches.length) batches.push({ picks: [], days: new Set(), bytes: 0, cbytes: 0 });
   
  /* the deleted picks count for the size too: what does not fit beside the first picks goes in parcels of its own */
  const delParts = [[]]; let delSize = batches[0].bytes || 200;
  deletes.forEach((d) => { const n = byteLength(d) + 1; if (delSize + n > limit) { delParts.push([]); delSize = 200; } delParts[delParts.length - 1].push(d); delSize += n; });
  delParts.forEach((part, i) => {
    const b = i ? { picks: [], days: new Set(), bytes: 0, cbytes: 0 } : batches[0], delDays = new Set(b.days); /* the days of the picks in the parcel are counted already */
    b.deletes = part.map((d) => {
      if (d.day && (delDays.has(d.day) || delDays.size < IH_TK3_DELTA_MAX_DAYS)) { delDays.add(d.day); return d; }
      return { key: d.key };
    });
    if (i) batches.splice(i, 0, b);
  });
  const runBatches = isExit ? batches.slice(0, 1) : batches;
  const refetch = new Set();
  let _rdLastPostAt = 0;
   
  for (let bi = 0; bi < runBatches.length; bi++) {
    const b = runBatches[bi];
    const body = { picks: b.picks.map((it) => it.payload) };
    if (b.deletes && b.deletes.length) body.deletes = b.deletes;
    if (bi > 0) { const _rdGap = 1100 - (Date.now() - _rdLastPostAt); if (_rdGap > 0) await new Promise((r) => setTimeout(r, _rdGap)); }
    _rdLastPostAt = Date.now();
    g_ihTk3Stats.deltaPosts++;
    g_ihTk3Stats.picksPosted += body.picks.length;
    const { res, data } = await fetchTrackerJson(IH_TK3_BASE + "/delta", { method: "POST", body: JSON.stringify(body), headers: getTrackerHeaders(true), keepalive: !!isExit });
    if (res.status === 409 && data && data.error === "not_migrated") { g_ihTk3Mode = "legacy"; return null; }
     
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
