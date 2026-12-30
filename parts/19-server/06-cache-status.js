/* PART of new-worker.js. */
function sbDiag(o) {
  return {
    route: o.route,
    upstream: o.upstream,
    source: o.source == null ? null : o.source,
    upstreamStatus: o.upstreamStatus == null ? null : o.upstreamStatus,
    upstreamHttpStatus: o.upstreamHttpStatus == null ? (o.upstreamStatus == null ? null : o.upstreamStatus) : o.upstreamHttpStatus,
    appCode: o.appCode == null ? (o.upstreamAppCode == null ? null : o.upstreamAppCode) : o.appCode,
    contentType: o.contentType == null ? null : o.contentType,
    durationMs: o.durationMs == null ? null : o.durationMs,
    upstreamRequestStartEpochMs: o.upstreamRequestStartEpochMs == null ? null : o.upstreamRequestStartEpochMs,
    upstreamResponseEndEpochMs: o.upstreamResponseEndEpochMs == null ? null : o.upstreamResponseEndEpochMs,
    upstreamDurationMs: o.upstreamDurationMs == null ? null : o.upstreamDurationMs,
    upstreamAttempts: o.upstreamAttempts == null ? 0 : o.upstreamAttempts,
    previousUpstreamRequestStartEpochMs: o.previousUpstreamRequestStartEpochMs == null ? null : o.previousUpstreamRequestStartEpochMs,
    previousUpstreamResponseEndEpochMs: o.previousUpstreamResponseEndEpochMs == null ? null : o.previousUpstreamResponseEndEpochMs,
    previousUpstreamRoute: o.previousUpstreamRoute == null ? null : o.previousUpstreamRoute,
    sincePreviousStartMs: o.sincePreviousStartMs == null ? null : o.sincePreviousStartMs,
    sincePreviousResponseEndMs: o.sincePreviousResponseEndMs == null ? null : o.sincePreviousResponseEndMs,
    upstreamAttemptDetails: Array.isArray(o.upstreamAttemptDetails) ? o.upstreamAttemptDetails : [],
    gateStatus: o.gateStatus == null ? null : o.gateStatus,
    gateWaitMs: o.gateWaitMs == null ? null : o.gateWaitMs,
    gateError: o.gateError == null ? null : o.gateError,
    reportError: o.reportError == null ? null : o.reportError,
    cacheStatus: o.cacheStatus == null ? (o.cached ? (o.stale ? "stale" : "hit") : null) : o.cacheStatus,
    serverTiming: o.serverTiming == null ? ((o.gateWaitMs != null || o.upstreamDurationMs != null) ? [o.gateWaitMs != null ? "gate;dur=" + Math.max(0, Number(o.gateWaitMs) || 0) : null, o.upstreamDurationMs != null ? "sportybet;dur=" + Math.max(0, Number(o.upstreamDurationMs) || 0) : null].filter(Boolean).join(", ") : null) : o.serverTiming,
    retryAfterSec: o.retryAfterSec == null ? null : o.retryAfterSec,
    retries: o.retries || 0,
    requestId: o.requestId,
    requestTrace: o.requestTrace == null ? null : o.requestTrace,
    reason: o.reason == null ? null : o.reason,
    cached: !!o.cached,
    stale: !!o.stale,
    ageMs: o.ageMs == null ? 0 : o.ageMs,
    staleAgeMs: o.staleAgeMs == null ? null : o.staleAgeMs,
    upstreamBody: o.upstreamBody == null ? null : o.upstreamBody
  };
}

async function sbCacheStatusRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  let entries = 0, truncated = false, entriesError = null;
  try {
    if (env && env.BRAIN_BUCKET) {
      let cursor = undefined;
      for (let page = 0; page < 5; page++) {
        const l = await env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000, cursor: cursor });
        entries += ((l && l.objects) || []).length;
        truncated = !!(l && l.truncated);
        if (!truncated) break;
        cursor = l.cursor;
        if (!cursor) break;
      }
    }
  } catch (e) { entries = null; entriesError = String(e && e.message || e); }
  const shared = await sbSharedGateStatus(env);
  return bbSportyJson({
    ok: true,
    version: "ih-v1.0.0-basketball-parity-port",
    sharedGate: shared,
    entries: entries, truncated: truncated, entriesError: entriesError,
    listFreshMs: SB_LIST_FRESH_MS,
    eventFreshMs: SB_EVENT_FRESH_MS,
    staleMs: SB_STALE_MS,
    at: Date.now()
  }, 200, sbCacheHeaders("miss", 0, { "X-Request-Id": sbReqId() }));
}
