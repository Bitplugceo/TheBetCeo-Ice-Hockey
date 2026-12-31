/* PART of new-worker.js. */
var LEARN_POST_MAX_ROWS = 200;
var LEARN_LIST_MAX = 5000;
var LEARN_IDS_MAX = 40;
var LEARN_RETIRE_MS = 120 * 86400000;
function learnParseJsonCap(text, maxBytes) {
  if (!text || bytesOf(text) > maxBytes) return null;
  try { return JSON.parse(text); } catch (_) { return null; }
}
async function learnTombsLoad(env, userKey) {
  /* Design: a read that fails is an error, never an empty list, or deleted records would come back. */
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/tombstones.json"); if (!o) return new Set();
  let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {}
  if (!Array.isArray(j)) throw new Error("tombstones_unreadable");
  const set = new Set(j.map(String)); set.etag = o.etag;
  return set;
}
async function learnTombsAdd(env, userKey, ids) {
  for (let i = 0; i < 6; i++) {
    const set = await learnTombsLoad(env, userKey), before = set.size; ids.forEach((id) => set.add(id));
    if (await env.BRAIN_BUCKET.put(LEARN_V1_PREFIX + userKey + "/tombstones.json", JSON.stringify(Array.from(set)), { onlyIf: set.etag ? { etagMatches: set.etag } : { etagDoesNotMatch: "*" } }) !== null) return { added: set.size - before, size: set.size };
  }
  throw new Error("tombstones_busy");
}
/* the limits are bytes, and a letter can be more than one */
/* a slip is read once and never further than its limit, before anything is looked up for it */
async function readSlip(request, max) {
  const parts = []; let n = 0; const rd = request.body && request.body.getReader ? request.body.getReader() : null; if (!rd) { const t = await request.text(); return bytesOf(t) > max ? null : t; }
  for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > max) { try { await rd.cancel(); } catch (_e) {} return null; } parts.push(c.value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder().decode(all);
}
function bytesOf(t) { return new TextEncoder().encode(String(t)).length; }
async function learnListBatchIds(env, userKey, cap) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", ids = [], up = {}, old = [], now = Date.now();
  Object.defineProperty(ids, "up", { value: up, enumerable: false });
  Object.defineProperty(ids, "old", { value: old, enumerable: false });
  let cursor;
  for (let page = 0; page < 10; page++) {
    const cur = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of (cur && cur.objects) || []) {
      const k = String(o.key || ""), id = k.slice(prefix.length);
      if (!k.startsWith(prefix) || !id || !LEARN_BATCH_ID_RE.test(id)) continue;
      const t = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0;
      if (t > 0 && now - t > LEARN_RETIRE_MS) { old.push(k); continue; }
      if (ids.length >= cap && !(id in up)) { ids.truncated = true; break; }
      if (id in up) { up[id] = Math.max(up[id], t); continue; }
      ids.push(id); up[id] = t;
    }
    if (!cur || !cur.truncated || ids.length >= cap || page === 9) { if (cur && cur.truncated) ids.truncated = true; break; }
    cursor = cur.cursor;
  }
  return ids;
}
async function learnFetchRows(env, userKey, ids, cap) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", rows = [];
  for (let i = 0; i < ids.length && rows.length < cap; i += 40) {
    const objs = await Promise.all(ids.slice(i, i + 40).map((id) => env.BRAIN_BUCKET.get(prefix + id)));
    for (let k = 0; k < objs.length; k++) {
      const o = objs[k];
      if (!o) continue;
      const row = learnParseJsonCap(await o.text(), LEARN_POST_MAX_BYTES);
      if (row && typeof row === "object" && String(row.id) === String(ids[i + k]) && LEARN_BATCH_ID_RE.test(String(row.id))) rows.push(row);
      if (rows.length >= cap) break;
    }
  }
  return rows;
}
var BB_EVIDENCE_BASE_MAX_BYTES = 90 * 1024 * 1024;
async function ihEvidenceBaseRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const key = BB_EVIDENCE_PREFIX + userKey + "/base.json.gz";
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: true, v: 1, base: null }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "X-Base-Saved": String(obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : ""), ...TRACKER_NO_STORE_HEADERS } });
  }
  if (request.method === "PUT" || request.method === "POST") {
    const frozen = await bbMaintGate(env, "evidence_base"); if (frozen) return frozen;
    const len = Number(request.headers.get("Content-Length") || 0);
    if (!(len > 20)) return learnJson({ ok: false, v: 1, error: "length_required" }, 411);
    if (len > BB_EVIDENCE_BASE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_BASE_MAX_BYTES }, 413);
    const stream = request.body; if (!stream) return learnJson({ ok: false, v: 1, error: "no_body" }, 400);
    const fixed = new FixedLengthStream(len); request.body.pipeTo(fixed.writable).catch(function () {});
    await env.BRAIN_BUCKET.put(key, fixed.readable, { httpMetadata: { contentType: "application/gzip" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: len });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
/* our market -> its number at the bookmaker and, for the first period, the period; of a team market the home team's stands first */
var IH_SHADOW_IDS = { ft: ["18"], p1: ["446", 1], handicap: ["410"], team_a: ["19", "20"], team_b: ["20", "19"] };
