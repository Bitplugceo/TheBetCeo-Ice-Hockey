/* PART of new-worker.js. */
async function ihLearnRoute(request, env, url, ctx) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const sub = url.pathname.slice("/learn-sync/v1/".length);
  const prefix = LEARN_V1_PREFIX + userKey + "/b/";
  if (request.method === "GET" && sub === "batches") {
    if (url.searchParams.get("list")) {
      const ids = await learnListBatchIds(env, userKey, LEARN_LIST_MAX);
      const tombs = await learnTombsLoad(env, userKey);
      const kept = ids.filter((id) => !tombs.has(id)), up = {};
      kept.forEach((id) => { if (ids.up[id]) up[id] = ids.up[id]; });
      if (ids.old.length) { const gone = ids.old.slice(0, 200); const p = Promise.all(gone.map((k) => env.BRAIN_BUCKET.delete(k).catch(() => null))); try { ctx && ctx.waitUntil ? ctx.waitUntil(p) : await p; } catch (_w) {} }
      return learnJson({ ok: true, v: 1, ids: kept, up: up, truncated: !!ids.truncated, tombs: Array.from(tombs), retiredNow: Math.min(200, ids.old.length) });
    }
    const ids = tk3IdList(url.searchParams.get("ids"), LEARN_BATCH_ID_RE, LEARN_IDS_MAX);
    if (!ids) return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
    const gone = await learnTombsLoad(env, userKey); /* a deleted record is in no answer, whether its file is gone or not */
    return learnJson({ ok: true, v: 1, rows: await learnFetchRows(env, userKey, ids.filter((id) => !gone.has(id)), LEARN_IDS_MAX) });
  }
  if (request.method !== "POST") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
  const frozen = await bbMaintGate(env, "learner_sync"); if (frozen) return frozen;
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > LEARN_POST_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: LEARN_POST_MAX_BYTES }, 413);
  const text = await request.text();
  if (bytesOf(text) > LEARN_POST_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: LEARN_POST_MAX_BYTES }, 413);
  const body = learnParseJsonCap(text, LEARN_POST_MAX_BYTES);
  if (!body || typeof body !== "object") return learnJson({ ok: false, v: 1, error: "bad_json" }, 400);
  if (sub === "delete") {
    const asked = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])], ids = asked.filter((id) => LEARN_BATCH_ID_RE.test(id));
    if (asked.length > 200) return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: 200 }, 400);
    if (!ids.length) return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    const noted = await learnTombsAdd(env, userKey, ids);
    const failed = []; await Promise.all(ids.map((id) => env.BRAIN_BUCKET.delete(prefix + id).catch(() => { failed.push(id); })));
    if (failed.length) return learnJson({ ok: false, v: 1, error: "delete_failed", failed, tombstones: noted.size }, 502);
    return learnJson({ ok: true, v: 1, deleted: noted.added, failed: 0, bad: asked.length - ids.length, tombstones: noted.size });
  }
  if (sub === "batches") {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) return learnJson({ ok: false, v: 1, error: "no_rows" }, 400);
    if (rows.length > LEARN_POST_MAX_ROWS) return learnJson({ ok: false, v: 1, error: "too_many_rows", maxRows: LEARN_POST_MAX_ROWS }, 400);
    const tombs = await learnTombsLoad(env, userKey), now = Date.now();
    let stored = 0, skipped = 0;
    rows.forEach(function (r) { if (r && Array.isArray(r.markets)) r.markets.forEach(function (m) { if (m && typeof m === "object") { delete m.shadowPrice; delete m.paid; } }); }); /* odds are not recorded (1 Jan 2027) */
    const outs = [];
    for (const row of rows) {
      const id = row && typeof row === "object" ? String(row.id || "") : "";
      if (!id || !LEARN_BATCH_ID_RE.test(id) || tombs.has(id)) { skipped++; continue; }
      const t = Number(row.eventDateMs || row.capturedAtMs || 0);
      if (t > 0 && now - t > LEARN_RETIRE_MS) { skipped++; continue; }
      let s; try { s = JSON.stringify(row); } catch (_) { skipped++; continue; }
      if (!s || s.length > LEARN_POST_MAX_BYTES) { skipped++; continue; }
      outs.push([prefix + id, s]);
    }
    for (let i = 0; i < outs.length; i += 40) {
      await Promise.all(outs.slice(i, i + 40).map(([k, v]) => env.BRAIN_BUCKET.put(k, v)));
      stored += Math.min(40, outs.length - i);
    }
    return learnJson({ ok: true, v: 1, stored, skipped });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
