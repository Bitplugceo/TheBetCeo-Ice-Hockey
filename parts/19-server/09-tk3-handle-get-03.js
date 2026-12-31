/* PART of new-worker.js. */
async function writeTrackerState(env, userKey, incomingState) {
  const store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const key = getTrackerStateKey(userKey);
  const safeIncoming = normalizeTrackerState(incomingState || {});
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const cur = await store.getVersioned(key);
    let currentState;
    if (!cur) {
      currentState = cloneDefaultTrackerState();
    } else {
      try {
        currentState = normalizeTrackerState(JSON.parse(cur.text));
      } catch {
        let h = 5381; for (let i = 0; i < cur.text.length; i++) h = ((h << 5) + h + cur.text.charCodeAt(i)) >>> 0;
            await store.putIf(key + ":unreadable-" + h.toString(36), cur.text, null); /* one copy of the same bytes, however often it is tried */
        if (isTrackerStateMeaningfullyEmpty(safeIncoming)) throw new Error("tracker_state_unreadable");
        currentState = cloneDefaultTrackerState();
      }
    }
    if (isTrackerStateMeaningfullyEmpty(safeIncoming) && !isTrackerStateMeaningfullyEmpty(currentState)) {
      return currentState;
    }
    const mergedState = mergeTrackerStates(currentState, safeIncoming);
    const nextState = normalizeTrackerState({
      ...mergedState,
      updatedAt: new Date(Math.max(
        getTrackerStateUpdatedAtMs(currentState),
        getTrackerStateUpdatedAtMs(safeIncoming),
        Date.now()
      )).toISOString()
    });
    if (await store.putIf(key, JSON.stringify(nextState), cur ? cur.etag : null))
      return nextState;
  }
  throw new Error("tk3_write_conflict");
}
var TK3_RMW_ATTEMPTS = 5;
var TK3_CONFLICT = { tk3Conflict: true };
var TK3_MAX_BODY = 150 * 1024;
var TK3_MAX_PICKS = 30;
var TK3_MAX_DAYS_PER_POST = 2;
var TK3_MAX_IDS_PER_GET = 40;
var TK3_LEGACY_GET_ENABLED = true;
var TK3_JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS };
function tk3Text(body, status = 200) {
  return new Response(body, { status, headers: TK3_JSON_HEADERS });
}
function tk3Err(status, error, extra = {}) {
  return tk3Text(JSON.stringify({ ok: false, v: 3, error, ...extra }), status);
}
async function tk3HasV2(env, userKey) {
  const s = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(getTrackerStateKey(userKey), { type: "stream" });
  if (!s)
    return false;
  try {
    await s.cancel();
  } catch (_) {
  }
  return true;
}
function tk3IdList(raw, re, max) {
  const ids = [...new Set(String(raw || "").split(",").map((s) => s.trim()).filter(Boolean))];
  if (!ids.length || ids.length > max || !ids.every((id) => re.test(id)))
    return null;
  return [...new Set(ids)];
}
function tk3Whole(text, list) { try { const v = JSON.parse(text); return v && typeof v === "object" && Array.isArray(v) === list; } catch (_e) { return false; } }
async function tk3HandleGet(env, userKey, sub, url) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  if (sub === "manifest") {
    const m = await r2Store.get(tk3Key(userKey, "m"));
    if (m != null)
      return tk3Whole(m, false) ? tk3Text(m) : tk3Err(503, "manifest_unreadable", { retryable: true });
    if (await tk3HasV2(env, userKey))
      return tk3Text('{"v":3,"notMigrated":true}');
    return tk3Text(JSON.stringify(tk3EmptyManifest()));
  }
  if (sub === "chunks" || sub === "snaps") {
    const isChunk = sub === "chunks";
    const ids = tk3IdList(url.searchParams.get(isChunk ? "ids" : "days"), isChunk ? TK3_CHUNK_ID_RE : TK3_DAY_RE, TK3_MAX_IDS_PER_GET);
    if (!ids)
      return tk3Err(400, "bad_ids");
    const texts = await Promise.all(ids.map((id) => r2Store.get(tk3Key(userKey, (isChunk ? "c:" : "s:") + id))));
    const broken = ids.filter((id, i) => texts[i] != null && !tk3Whole(texts[i], isChunk));
    if (broken.length)
      return tk3Err(503, "unreadable", { ids: broken, retryable: true });
    if (texts.some((t) => t == null)) {
      const m = await r2Store.get(tk3Key(userKey, "m"));
      if (m != null && !tk3Whole(m, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
      const known = m == null ? {} : JSON.parse(m)[isChunk ? "chunks" : "snaps"] || {}, gone = ids.filter((id, i) => texts[i] == null && known[id] && Number(known[id].n) > 0);
      if (gone.length) return tk3Err(503, "unreadable", { ids: gone, retryable: true });
    }
    const parts = ids.map((id, i) => JSON.stringify(id) + ":" + (texts[i] || (isChunk ? "[]" : "{}")));
    return tk3Text('{"ok":true,"v":3,"' + sub + '":{' + parts.join(",") + "}}");
  }
  return tk3Err(404, "unknown_endpoint");
}
