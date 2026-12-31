/* PART of new-worker.js. */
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

