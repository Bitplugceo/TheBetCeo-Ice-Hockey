/* PART of index.html. */
 

var IH_TK3_BASE = TRACKER_API_URL + "/v3";

 
 
var IH_TK3_BUNDLE_BYTES = 256 * 1024;       
 
var IH_TK3_SNAP_BUNDLE_BYTES = 400 * 1024;
 
var IH_TK3_DELTA_BYTES = 60 * 1024;         
 
var IH_TK3_DELTA_CHUNK_BYTES = 256 * 1024;  
 
var IH_TK3_DELTA_MAX_PICKS = 30;
 
var IH_TK3_DELTA_MAX_DAYS = 2;

 
 
var IH_TK3_IDS_PER_GET = 40;

 
 
var g_ihTk3Mode = null;           
 
var g_ihTk3Manifest = null;
 
var g_ihTk3Cache = null;          
 
var g_ihTk3ServerTomb = new Set();
 
var g_ihTk3HashMemo = new Map();  
 
var g_ihTk3SnapLoading = null;

 
 
var g_ihTk3Stats = { manifestFetches: 0, fullDownloads: 0, chunkRequests: 0, chunkIdsFetched: 0, deltaPosts: 0, picksPosted: 0,
  snapRequests: 0, snapsAttached: 0, cacheLoaded: false, cacheCorrupt: false, seededFromCache: false, lastError: null };

 
 
try { window.__ihTk3Stats = g_ihTk3Stats; } catch (_e) {}
var g_ihPersist = { local: { ok: null, at: 0, picks: 0, err: "" }, pull: { ok: null, at: 0, err: "" }, push: { ok: null, at: 0, err: "" } };
function ihPersistMark(kind, ok, err, extra) { try { g_ihPersist[kind] = Object.assign({ ok: !!ok, at: Date.now(), err: ok ? "" : String(err || "").slice(0, 80) }, extra || {}); } catch (_e) {} }
try { window.__ihPersist = g_ihPersist; } catch (_e) {}
function ihPersistSectionHtml() {
  try {
    const P = g_ihPersist, t = (ms) => (ms ? safeText(ihFmt12DateTime(ms)) : "never");
    const st = (o) => (o.ok === null ? "NaN" : o.ok ? "OK" : "FAIL");
    const sub = (o) => t(o.at) + (o.ok === false && o.err ? " · " + safeText(o.err) : "");
    const mem = (AppState.tracker.state.activePicks || []).length + (AppState.tracker.state.archivedPicks || []).length;
    const atRisk = P.local.ok === false || P.push.ok === false || !!g_ihTrackerSyncError;
    const ms = (n, v, s2) => `<div class="tracker-mini-stat"><div class="name">${n}</div><div class="value">${v}</div><div class="sub">${s2}</div></div>`;
    return `<div class="tracker-analytics-section"><div class="tracker-analytics-section-head"><div class="tracker-analytics-section-title">Tracker Persistence</div><div class="tracker-analytics-section-meta">${atRisk ? "AT RISK" : "SAVED"}</div></div><div class="tracker-analytics-section-body"><div class="tracker-mini-stat-grid">` +
      ms("Local save", st(P.local), P.local.ok === false ? safeText(P.local.err || "failed") : "last " + t(P.local.at)) +
      ms("Stored = memory", P.local.ok === null ? "NaN" : P.local.ok && P.local.picks === mem ? "YES" : P.local.ok ? "CHANGED" : "NO", P.local.ok ? P.local.picks + " picks, read back after saving" + (P.local.picks !== mem ? " · " + mem + " in memory now" : "") : P.local.ok === null ? "not checked yet" : "the picks on this screen are not in the phone's storage") +
      ms("Worker pull", st(P.pull), sub(P.pull)) +
      ms("Worker push", st(P.push), sub(P.push)) +
      `</div></div></div>`;
  } catch (_e) { return ""; }
}
 
function ihTk3Day(p) {
  const s = String((p && (p.createdAt || p.eventDate)) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const t = Date.parse(s);
  return ihStrictFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
 
function ihTk3IsSettled(p) { const st = String((p && p.resultStatus) || "").toLowerCase(); return st !== "" && st !== "pending"; }
 
function ihTk3Key(p) { return p ? String(p.pickId || p.signature || "") : ""; }
 
function ihTk3CacheKey(kind) { return "ih_tk3:" + getTrackerUserKey() + ":" + kind; }
 
function ihTk3Stable(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return "[" + v.map(ihTk3Stable).join(",") + "]";
  const ks = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return "{" + ks.map((k) => JSON.stringify(k) + ":" + ihTk3Stable(v[k])).join(",") + "}";
}
 
function ihTk3HashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ":" + s.length; }
 
 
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
 
function ihTk3CachedStateFrom(cache) {
  const act = [], arc = [];
   
  for (const id in cache.chunks) {
    const target = id.charAt(0) === "r" ? arc : act;
    cache.chunks[id].picks.forEach((p) => { if (!ihTk3IsTomb(p) && !ihIsPermaDeletedPick(p)) target.push(p); });
  }
  return { activePicks: act, archivedPicks: arc };
}
 

 
 
async function ihTk3GetManifest() {
  g_ihTk3Stats.manifestFetches++;
  let res, data;
  try { ({ res, data } = await fetchTrackerJson(IH_TK3_BASE + "/manifest", { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) })); }
  catch (_pe) { ihPersistMark("pull", false, _pe && _pe.message || _pe); throw _pe; }
  ihPersistMark("pull", !!res.ok, "HTTP " + res.status);
   
  /* a refusal says nothing about the kind of server: it is asked again later */
  if (!res.ok) throw new Error("fetch of the server's list of picks failed: HTTP " + res.status);
if (!data || data.v !== 3 || data.notMigrated || !data.chunks || typeof data.chunks !== "object" || Array.isArray(data.chunks)) {
g_ihTk3Mode = "legacy";
    return null;
  }
  g_ihTk3Mode = "v3";
  g_ihTk3Manifest = data;
  g_ihTk3ServerTomb = new Set(Array.isArray(data.tomb) ? data.tomb.map(String) : []);
  return data;
}

 
 
async function ihTk3DetectMode() {
  if (g_ihTk3Mode) return g_ihTk3Mode;
  try { await ihTk3GetManifest(); } catch (_e) { return null; }
  return g_ihTk3Mode;
}

 
 
async function ihTk3FetchChunks(ids, manifest) {
  const got = {};
  const bundles = ihTk3Budget(ids, (id) => (manifest.chunks[id] && manifest.chunks[id].b) || 1, IH_TK3_BUNDLE_BYTES);
   
  for (const b of bundles) {
    g_ihTk3Stats.chunkRequests++;
    const { res, data } = await fetchTrackerJson(IH_TK3_BASE + "/chunks?ids=" + encodeURIComponent(b.join(",")), { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", headers: getTrackerHeaders(false) });
    if (!res.ok || !data || !data.chunks) throw new Error("chunk download failed (HTTP " + res.status + ")");
    b.forEach((id) => { if (!Array.isArray(data.chunks[id])) throw new Error("tracker chunk missing from response: " + id); got[id] = data.chunks[id]; });
    g_ihTk3Stats.chunkIdsFetched += b.length;
  }
  return got;
}
 
 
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
