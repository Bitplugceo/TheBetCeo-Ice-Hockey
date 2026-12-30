/* PART of new-worker.js. */

var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}

function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "stats.fn.sportradar.com") return { sportradar: true };
  return null;
}

/* Design: Special-teams stats come free from Sportradar for every league it covers. */
var IH_ADV_PREFIX = "ihadv/v1/";
var IH_ADV_NONE_RETRY_MS = 12 * 3600 * 1000;
/* LOCKED INPUT ihAdvNum: owner order, do not change. */
function ihAdvNum(v) { const n = typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? n : null; } /* nothing written is not zero */
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvSlim: owner order, do not change. */
function ihAdvSlim(doc) {
  const d = doc && doc.doc && doc.doc[0] && doc.doc[0].data, v = d && d.values;
  if (!v) return null;
  const side = (k) => { const x = v[k] && v[k].value; return x && typeof x === "object" ? x : null; };
  const ppg = side("1072"), pp = side("1075"), pen = side("1070"), pim = side("suspensionminutes"), pos = side("110"), shg = side("1073");
  if (!ppg || !pp) return null;
  const one = (w) => ({ ppg: ihAdvNum(ppg[w]), pp: ihAdvNum(pp[w]), pen: pen ? ihAdvNum(pen[w]) : null, pim: pim ? ihAdvNum(pim[w]) : null, pos: pos ? ihAdvNum(pos[w]) : null, shg: shg ? ihAdvNum(shg[w]) : null });
  const h = one("home"), a = one("away");
  if (h.ppg == null || h.pp == null || a.ppg == null || a.pp == null) return null;
  return { h: h, a: a };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihAdvRetireTick: owner order, do not change. */
async function ihAdvRetireTick(env) {
  const bucket = env && env.BRAIN_BUCKET;
  if (!bucket) return { ok: false };
  let cursor = null;
  try { const c = await bucket.get(IH_ADV_PREFIX + "_cursor"); if (c) cursor = (await c.text()) || null; } catch (_c) {}
  const page = await bucket.list(cursor ? { prefix: IH_ADV_PREFIX, cursor: cursor, limit: 1000 } : { prefix: IH_ADV_PREFIX, limit: 1000 });
  const cut = Date.now() - 120 * 86400000;
  const old = (page.objects || []).filter((o) => o.key !== IH_ADV_PREFIX + "_cursor" && o.uploaded && new Date(o.uploaded).getTime() < cut).map((o) => o.key);
  for (let i = 0; i < old.length; i += 100) await Promise.all(old.slice(i, i + 100).map((k) => bucket.delete(k).catch(() => null)));
  if (page.truncated && page.cursor) await bucket.put(IH_ADV_PREFIX + "_cursor", page.cursor); else await bucket.delete(IH_ADV_PREFIX + "_cursor").catch(() => null);
  return { ok: true, deleted: old.length };
}
/* END LOCKED INPUT */
/* Design: The numbers of the coming games (tools/ratings-job.mjs writes them every day). The stored file goes out as it is, so it costs no computing time. */
async function ihRatingsRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (url.searchParams.get("brain") === "1") { const b = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("brain/v1/hockey/status.json") : null; return b ? new Response(b.body, { headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : jsonResponse({ ok: false, error: "no_status_yet" }, 404); }
  /* ?players=1: what the missing players of the coming games are worth, made every hour (tools/players-job.mjs) */
  if (url.searchParams.get("players") === "1") { const p = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("ih-seasons/v1/players-play.json.gz") : null; return p ? new Response(p.body.pipeThrough(new DecompressionStream("gzip")), { headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : jsonResponse({ ok: false, error: "no_absences_yet" }, 404); }
  const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("ih-seasons/v1/next.json.gz") : null;
  if (!o) return jsonResponse({ ok: false, error: "no_ratings_yet" }, 404);
  const plain = url.searchParams.get("plain") === "1";
  return new Response(plain ? o.body.pipeThrough(new DecompressionStream("gzip")) : o.body, { headers: { ...CORS_HEADERS, "Content-Type": plain ? "application/json" : "application/gzip", "Cache-Control": "private, max-age=10800" } });
}
/* LOCKED INPUT ihAdvRoute: owner order, do not change. */
async function ihAdvRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "GET") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  const ids = String(url.searchParams.get("ids") || "").split(",").map((x) => x.trim()).filter((x) => /^\d{1,12}$/.test(x));
  const uniq = Array.from(new Set(ids)).slice(0, 20);
  if (!uniq.length) return jsonResponse({ ok: false, error: "no_ids" }, 400);
  const bucket = env && env.BRAIN_BUCKET, now = Date.now(), out = {};
  let fetched = 0, cached = 0;
  await Promise.all(uniq.map(async (id) => {
    if (bucket) {
      try {
        const o = await bucket.get(IH_ADV_PREFIX + id + ".json");
        if (o) {
          const j = JSON.parse(await o.text());
          if (j && j.s) { out[id] = j.s; cached++; return; }
          if (j && now - (Number(j.at) || 0) < IH_ADV_NONE_RETRY_MS) { out[id] = null; cached++; return; }
        }
      } catch (_e) {}
    }
    let slim = null;
    try {
      const r = await fetch(SB_SR_GISMO_BASE + "match_detailsextended/" + id, { signal: AbortSignal.timeout(9000), headers: { Accept: "application/json, text/plain, */*" } });
      fetched++;
      if (r.status !== 200) { out[id] = null; return; }
      slim = ihAdvSlim(await r.json());
    } catch (_f) { out[id] = null; return; }
    out[id] = slim;
    if (bucket) { try { await bucket.put(IH_ADV_PREFIX + id + ".json", JSON.stringify({ v: 1, at: now, s: slim })); } catch (_p) {} }
  }));
  return jsonResponse({ ok: true, v: 1, stats: out, cached: cached, fetched: fetched }, 200, TRACKER_NO_STORE_HEADERS);
}
/* END LOCKED INPUT */

var LEARN_V1_PREFIX = "learn/";
var LEARN_BATCH_ID_RE = /^[A-Za-z0-9][A-Za-z0-9|_.:-]{0,127}$/;
var LEARN_POST_MAX_BYTES = 1536 * 1024;
function learnJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}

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
