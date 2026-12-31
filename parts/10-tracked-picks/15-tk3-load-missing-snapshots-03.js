/* PART of index.html. */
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
 
 
