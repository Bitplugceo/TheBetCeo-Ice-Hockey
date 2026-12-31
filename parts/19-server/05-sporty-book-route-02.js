/* PART of new-worker.js. */
async function bbSportyBookRoute(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
    } });
  }
  if (request.method !== "POST") return bbBookJson({ error: "method_not_allowed" }, 405);
  if (Number(request.headers.get("Content-Length") || 0) > 65536) return bbBookJson({ error: "body_too_large" }, 413);
  let body;
  try { const t = await request.text(); if (t.length > 65536) return bbBookJson({ error: "body_too_large" }, 413); body = JSON.parse(t); } catch (_e) { return bbBookJson({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object" || !Array.isArray(body.selections)) return bbBookJson({ error: "missing_selections" }, 400);
  const sels = body.selections;
  if (sels.length < 1 || sels.length > MAX_BOOK_SELECTIONS) return bbBookJson({ error: "selections_must_be_1_to_" + MAX_BOOK_SELECTIONS }, 400);
  const cleaned = [];
  for (let i = 0; i < sels.length; i++) {
    const s = sels[i];
    if (!s || typeof s !== "object") return bbBookJson({ error: "invalid_selection_at_index_" + i }, 400);
    let eventId = bbBookField(s.eventId, 60);
    const marketId = bbBookField(s.marketId, 40);
    const outcomeId = bbBookField(s.outcomeId, 80);
    const specifier = bbBookField(s.specifier, 200);
    if (s.specifier != null && String(s.specifier).trim() !== specifier) return bbBookJson({ error: "selection_" + i + "_bad_specifier" }, 400);
    if (!eventId || !marketId || !outcomeId) return bbBookJson({ error: "selection_" + i + "_missing_required_field" }, 400);
    if (/^\d+$/.test(eventId)) eventId = "sr:match:" + eventId;
    const sel = { eventId, marketId, outcomeId, specifier };
    if (s.productId != null && String(s.productId) !== "") { const pid = bbBookField(s.productId, 40); if (!pid || String(s.productId).trim() !== pid) return bbBookJson({ error: "selection_" + i + "_bad_product" }, 400); sel.productId = pid; }
    cleaned.push(sel);
  }
  const requestId = sbReqId();
  const payload = JSON.stringify({ selections: cleaned });
  const bookKey = "book:" + requestId;
  const out = await sbGateFetch(env, bookKey, SB_BOOK_URL, SB_BOOK_TIMEOUT_MS, "book", null, SB_USER_MAX_WAIT_MS, { method: "POST", body: payload });
  const diag = sbDiag({ route: "/sporty/book", upstream: SB_BOOK_URL, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbBookJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbBookJson({ ok: false, error: "rate_limited", reason: out.gate, detail: out.gateReason || null, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbBookJson({ ok: false, error: "upstream_fetch_failed", detail: out.error || "no_response", requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  if (!data) { diag.reason = "invalid_json"; return bbBookJson({ ok: false, error: "upstream_not_json", bizCode: null, requestId: requestId, _diag: diag }, 502); }
  const bizCode = data.bizCode != null ? Number(data.bizCode) : null;
  const message = data.message != null ? String(data.message) : "";
  if (out.status === 429 || bizCode === 19411 || bizCode !== 10000 && bbBookReason(bizCode, message) === "rate_limited" || /rate limit exceeded/i.test(out.text || "")) {
    diag.reason = "rate_limited";
    return bbBookJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 60) });
  }
  if (bizCode === 10000 && data.data && typeof data.data.shareCode === "string" && data.data.shareCode.trim()) {
    return bbBookJson({ ok: true, bizCode: 10000, message: "Success", data: { shareCode: data.data.shareCode.trim(), shareURL: [data.data.shareURL, data.data.shareUrl].find((x) => typeof x === "string" && x) || "" }, requestId: requestId, _diag: diag }, 200);
  }
  const status = out.res.ok && bizCode !== 10000 ? 422 : 502;
  return bbBookJson({ ok: false, error: message || "upstream_error", reason: bizCode === 10000 ? "missing_share_code" : bbBookReason(bizCode, message), bizCode, selections: cleaned.length, requestId: requestId, _diag: diag }, status);
}
var SB_BOOKING_URL = "https://www.sportybet.com/api/ng/orders/share/";
async function bbSportyBookingRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  const code = String(url.searchParams.get("code") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return bbSportyJson({ bizCode: 50200, error: "bad_code", hint: "code must be 4-12 alphanumeric chars" }, 400);
  const requestId = sbReqId();
  const upstream = SB_BOOKING_URL + encodeURIComponent(code);
  const out = await sbGateFetch(env, "booking:" + code, upstream, SB_UP_TIMEOUT_MS, "book", null, SB_USER_MAX_WAIT_MS);
  const diag = sbDiag({ route: "/sporty/booking", upstream: upstream, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbSportyJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbSportyJson({ ok: false, error: "rate_limited", reason: out.gate, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbSportyJson({ bizCode: 50200, error: "upstream_fetch_failed: " + String(out.error || "no_response"), requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  const isRateLimited = out.status === 429 || (data && Number(data.bizCode) === 19411) || /rate limit exceeded/i.test(out.text || "");
  if (isRateLimited) {
    diag.reason = "rate_limited";
    return bbSportyJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 60) });
  }
  if (!out.res.ok || !data) {
    diag.reason = !out.res.ok ? "upstream_http_" + out.status : "invalid_json";
    return bbSportyJson({ bizCode: 50200, error: "upstream " + out.status + ": " + String(out.text || "").slice(0, 300), requestId: requestId, _diag: diag }, 502);
  }
  return bbSportyJson(Object.assign({}, data, { requestId: requestId, _diag: diag }), 200);
}

function sbReqId() {
  try { return crypto.randomUUID(); }
  catch (_e) { return "req-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10); }
}
