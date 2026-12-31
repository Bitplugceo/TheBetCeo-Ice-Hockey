/* PART of index.html. */
function ihTk3LeanForUpload(p) {
const o = {};
let bytes = 2;
   
  for (const k in p) {
    if (k === "snapshot" || k.charCodeAt(0) === 95) continue;
    if (IH_TRACKER_HEAVY_FIELDS.indexOf(k) >= 0) continue;
const must = /^(?:pickId|signature|createdAt|eventDate)$/.test(k), v = !must && typeof p[k] === "string" && p[k].length > 2048 ? p[k].slice(0, 2048) : p[k];
let size = 0;
try { size = k.length + String(JSON.stringify(v)).length + 4; } catch (_e) { continue; }
if (!must && bytes + size > 45e3) continue;
bytes += size;
o[k] = v;
  }
  return o;
}
 
function ihTk3PickHash(p) {
  let q = p;
  try { q = ensureTrackedPickKeys(p); } catch (_e) {}
  return ihTk3HashStr(ihTk3Stable(ihTk3LeanForUpload(q)));
}
 
function ihTk3IsTomb(p) {
  if (!g_ihTk3ServerTomb || !g_ihTk3ServerTomb.size || !p) return false;
  return (p.pickId && g_ihTk3ServerTomb.has(String(p.pickId))) || (p.signature && g_ihTk3ServerTomb.has(String(p.signature)));
}
 
function ihTk3Budget(ids, sizeOf, maxBytes) {
  const out = []; let cur = [], b = 0;
   
  ids.forEach((id) => {
    const s = sizeOf(id) || 0;
    if (cur.length && (b + s > maxBytes || cur.length >= IH_TK3_IDS_PER_GET)) { out.push(cur); cur = []; b = 0; }
    cur.push(id); b += s;
  });
  if (cur.length) out.push(cur);
  return out;
}
 
 
async function ihTk3CacheRead() {
   
  try {
    const raw = await _ihIdbTx("readonly", (store) => store.get(ihTk3CacheKey("chunks")), 6000);
    if (!raw) return null;
    if (raw.v !== 1 || raw.user !== getTrackerUserKey() || !raw.chunks || typeof raw.chunks !== "object") throw new Error("cache header invalid");
    const chunks = {};
     
    for (const id in raw.chunks) {
      const e = raw.chunks[id];
      if (!e || typeof e.rev !== "number" || typeof e.text !== "string") throw new Error("cache entry invalid: " + id);
      const picks = JSON.parse(e.text);
      if (!Array.isArray(picks)) throw new Error("cache chunk not an array: " + id);
      chunks[id] = { rev: e.rev, picks };
    }
    g_ihTk3Stats.cacheLoaded = true;
    return { user: raw.user, manifestRev: raw.manifestRev || 0, chunks };
  } catch (err) {
    const why = String((err && err.message) || err), damaged = /cache header invalid|cache entry invalid|cache chunk not an array|unexpected|json/i.test(why);
    if (damaged) g_ihTk3Stats.cacheCorrupt = true;
    trackerDebug("tk3 cache unreadable/corrupt — full download", { error: why });
    /* only a damaged copy is thrown away; a slow or busy storage keeps its good one */
    if (damaged) try { await _ihIdbTx("readwrite", (store) => { store.delete(ihTk3CacheKey("chunks")); return null; }, 6000); } catch (_d) {}
    return null;
  }
}
 
async function ihTk3CacheWrite(cache) {
   
  try {
    const chunks = {};
    for (const id in cache.chunks) chunks[id] = { rev: cache.chunks[id].rev, text: JSON.stringify(cache.chunks[id].picks) };
    const rec = { v: 1, user: cache.user, manifestRev: cache.manifestRev || 0, chunks, savedAt: new Date().toISOString() };
    await _ihIdbTx("readwrite", (store) => { store.put(rec, ihTk3CacheKey("chunks")); return null; }, 8000);
    return true;
  } catch (err) {
    trackerDebug("tk3 cache write failed (next open will re-download)", { error: String((err && err.message) || err) });
    return false;
  }
}
 
async function ihTk3SnapCacheRead() {
   
  try {
    const raw = await _ihIdbTx("readonly", (store) => store.get(ihTk3CacheKey("snaps")), 6000);
    return raw && raw.v === 1 && raw.days && typeof raw.days === "object" ? raw : { v: 1, days: {} };
  } catch (_e) { return { v: 1, days: {} }; }
}
 
async function ihTk3SnapCacheWrite(rec) {
  try { await _ihIdbTx("readwrite", (store) => { store.put(rec, ihTk3CacheKey("snaps")); return null; }, 8000); } catch (_e) {}
}
 
