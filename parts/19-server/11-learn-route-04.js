/* PART of new-worker.js. */
function ihShadowAsks(row) {
  const home = row.roleA === "home" ? true : row.roleA === "away" ? false : null;
  return (Array.isArray(row.markets) ? row.markets : []).filter(function (m) { return m && typeof m === "object" && !(Number(m.paid) > 1) && Object.prototype.hasOwnProperty.call(IH_SHADOW_IDS, m.marketKey) && /^(OVER|UNDER|TEAM_A|TEAM_B)$/.test(String(m.side || "")); }).map(function (m) {
    const k = m.marketKey, id = IH_SHADOW_IDS[k], team = k === "team_a" || k === "team_b", sided = team || k === "handicap", n = m.line === null || m.line === undefined || m.line === "" ? NaN : Number(m.line), first = m.side === "OVER" ? 0 : m.side === "UNDER" ? 1 : (m.side === "TEAM_A") === home ? 0 : 1;
    return { id: row.eventId, at: Number(row.capturedAtMs), market: sided && home === null ? "" : team ? id[home ? 0 : 1] : id[0], part: k === "p1" ? 1 : undefined, line: k === "handicap" && home === false ? 0 - n : n, side: first, home: row.homeTeam, away: row.awayTeam, put: function (v) { m.shadowPrice = v; } };
  });
}
/* a prediction without a price of its own gets the price of another bookmaker at the same line, for the shadow measurement only (worker/books.js) */
async function ihLearnShadow(env, prefix, rows) {
  try {
    const now = Date.now(), fresh = [], old = [];
    rows.forEach(function (r) { if (!r || typeof r !== "object" || !Array.isArray(r.markets)) return; r.markets.forEach(function (m) { if (m && typeof m === "object") delete m.shadowPrice; }); (now - Number(r.capturedAtMs) < 10 * 60e3 ? fresh : old).push(r); });
    await shadowPrices(env.BRAIN_BUCKET, fresh.flatMap(ihShadowAsks), now);
    /* a record that comes again, with its results: what was noted at the first look stays */
    for (let i = 0; i < old.length; i += 40) await Promise.all(old.slice(i, i + 40).map(async function (r) {
      const o = LEARN_BATCH_ID_RE.test(String(r.id || "")) ? await env.BRAIN_BUCKET.get(prefix + r.id) : null, was = o ? learnParseJsonCap(await o.text(), LEARN_POST_MAX_BYTES) : null, by = {};
      ((was && was.markets) || []).forEach(function (m) { if (m && m.id && m.shadowPrice) by[m.id] = m.shadowPrice; }); r.markets.forEach(function (m) { if (m && by[m.id]) m.shadowPrice = by[m.id]; });
    }));
  } catch (_e) { /* saving the record comes first */ }
}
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
    await ihLearnShadow(env, prefix, rows);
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
