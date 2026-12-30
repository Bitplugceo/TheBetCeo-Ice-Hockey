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


var CB_BASE = "https://sports-api.cloudbet.com/pub/v2/odds";
var CB_CACHE_PREFIX = "icehockey-cloudbet/v1/";
var CB_LIST_FRESH_MS = 5 * 60 * 1000;
var CB_COMP_FRESH_MS = 3 * 60 * 1000;
var CB_EVENT_FRESH_MS = 60 * 1000;
var CB_FX_FRESH_MS = 3 * 60 * 1000;
var CB_STALE_MS = 24 * 60 * 60 * 1000;

/* LOCKED INPUT cbCacheKey: owner order, do not change. */
function cbCacheKey(kind, id) {
  return CB_CACHE_PREFIX + kind + "/" + id + ".json";
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbFetch: owner order, do not change. */
async function cbFetch(env, path, cacheKey, freshMs, staleMs, stop) {
  /* the saved copy, when it is younger than maxMs. A copy with a time in the future has no age and is not used (two server clocks may differ by a minute) */
  const saved = async function (maxMs, stale) {
    const cached = maxMs > 0 ? await sbCacheGet(env, cacheKey) : null, age = cached && cached.at ? Date.now() - cached.at : NaN;
    if (!(age > -6e4 && age < maxMs)) return null;
    let body = null;
    try { body = JSON.parse(cached.text); } catch (_e) {}
    return body && typeof body === "object" ? Object.assign({ body: body, cached: true, ageMs: Math.max(0, age) }, stale ? { stale: true } : null) : null;
  };
  /* "fresh" means at most 15 seconds old, never one more question this instant */
  const fresh = await saved(Math.max(freshMs, 15000), false);
  if (fresh) return fresh;
  const key = env && env.CLOUDBET_API_KEY ? String(env.CLOUDBET_API_KEY).trim() : "";
  if (!key) return (await saved(staleMs, true)) || { error: "missing_cloudbet_key" };
  let res = null, text = "";
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 20000), ends = function () { controller.abort(); };
  if (stop) { if (stop.aborted) { clearTimeout(timer); return { error: "cloudbet_stopped" }; } stop.addEventListener("abort", ends, { once: true }); }
  try {
    res = await fetch(CB_BASE + path, { headers: { "X-API-Key": key, "accept": "application/json" }, signal: controller.signal });
    text = await sbReadText(res, 20000);
  } catch (e) {
    if (stop && stop.aborted) return { error: "cloudbet_stopped" };
    return (await saved(staleMs, true)) || { error: "cloudbet_fetch_failed", detail: String(e && e.message || e) };
  } finally {
    clearTimeout(timer); if (stop) stop.removeEventListener("abort", ends);
  }
  if (!res.ok) {
    return (await saved(staleMs, true)) || { error: "cloudbet_http_" + res.status, status: res.status, snippet: String(text || "").slice(0, 200) };
  }
  let data = null;
  try { data = JSON.parse(text); } catch (_e) {}
  if (!data || typeof data !== "object" || !Object.keys(data).length) return (await saved(staleMs, true)) || { error: "cloudbet_not_json" };
  if (freshMs > 0 || staleMs > 0) await sbCachePut(env, cacheKey, JSON.stringify(data), false); /* a copy nobody reads is not kept */
  return { body: data, cached: false, ageMs: 0, durationMs: Date.now() - t0, status: res.status };
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbParseKv: owner order, do not change. */
function cbParseKv(s) {
  const out = {};
  String(s || "").split("&").forEach(function (kv) {
    const i = kv.indexOf("=");
    if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1);
  });
  return out;
}
/* END LOCKED INPUT */
/* the earliest game first, a game without a start last */
function cbByStart(a, b) { const t = function (e) { return e && Number(e.estimateStartTime) > 0 ? Number(e.estimateStartTime) : 9e15; }; return t(a) - t(b); }
/* LOCKED INPUT cbNum: owner order, do not change. */
function cbNum(v) { if (typeof v !== "number" && (typeof v !== "string" || v.trim() === "")) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
/* Design: our total is the one of regular time. Cloudbet calls that one ice_hockey.total; its ice_hockey.totals counts overtime too and is not used. */
var CB_MARKET_MAP = {
  "ice_hockey.winner": { sbId: "219", name: "Money Line", group: "ml" },
  "ice_hockey.handicap": { sbId: "223", name: "Handicap", group: "hcp" },
  "ice_hockey.total": { sbId: "225", name: "Total", group: "total" },
  "ice_hockey.team_total": { sbId: "tt", name: "Team Total", group: "team_total" }
};
var CB_EXPLICITLY_UNSUPPORTED_MARKETS = new Set(["ice_hockey.totals"]);
/* LOCKED INPUT cbClassifyMarketKeys: owner order, do not change. */
function cbClassifyMarketKeys(ev) {
  const res = { supported: [], explicitlyUnsupported: [], unknown: [] };
  const markets = ev && ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    if (Object.prototype.hasOwnProperty.call(CB_MARKET_MAP, mk)) res.supported.push(mk);
    else if (CB_EXPLICITLY_UNSUPPORTED_MARKETS.has(mk)) res.explicitlyUnsupported.push(mk);
    else res.unknown.push(mk);
  });
  return res;
}
/* END LOCKED INPUT */
var CB_COMPETITION_ALIASES = {};
/* LOCKED INPUT cbCanonicalComps: owner order, do not change. */
function cbCanonicalComps(comps) {
  const seen = Object.create(null);
  const out = [];
  (comps || []).forEach(function (c) {
    const raw = String(c || "").trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const canon = Object.prototype.hasOwnProperty.call(CB_COMPETITION_ALIASES, lower) ? CB_COMPETITION_ALIASES[lower] : raw;
    const k = canon.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    out.push(canon);
  });
  return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbLineNum: owner order, do not change. */
function cbLineNum(v) {
  if (v == null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbResolveTeamSide: owner order, do not change. */
function cbResolveTeamSide(team, homeKey, awayKey, homeNameKey, awayNameKey) {
  const t = String(team == null ? "" : team).trim().toLowerCase();
  if (!t) return null;
  if (t === "home") return true;
  if (t === "away") return false;
  const hk = String(homeKey || "").trim().toLowerCase();
  const ak = String(awayKey || "").trim().toLowerCase();
  const isH = (!!hk && t === hk) || (!!homeNameKey && t === homeNameKey);
  const isA = (!!ak && t === ak) || (!!awayNameKey && t === awayNameKey);
  if (isH && !isA) return true;
  if (isA && !isH) return false;
  return null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbOutcome: owner order, do not change. */
function cbOutcome(outcomeKey, group, homeName, awayName) {
  const k = String(outcomeKey == null ? "" : outcomeKey).trim().toLowerCase();
  if (group === "ml" || group === "hcp") {
    if (k === "home") return { id: "1", desc: homeName, side: "home" };
    if (k === "away") return { id: "2", desc: awayName, side: "away" };
    return null;
  }
  if (k === "over") return { id: "12", desc: "Over", side: "over" };
  if (k === "under") return { id: "13", desc: "Under", side: "under" };
  return null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbMapMarkets: owner order, do not change. */
function cbMapMarkets(ev) {
  const out = [];
  if (!ev || typeof ev !== "object") return out;
  const homeName = ev.home && ev.home.name || "Home";
  const awayName = ev.away && ev.away.name || "Away";
  const homeKey = ev.home && ev.home.key || "";
  const awayKey = ev.away && ev.away.key || "";
  const homeNameKey = String(homeName).toLowerCase();
  const awayNameKey = String(awayName).toLowerCase();
  const markets = ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    const cfg = CB_MARKET_MAP[mk];
    if (!cfg) return;
    const submarkets = markets[mk] && markets[mk].submarkets || {};
    Object.keys(submarkets).forEach(function (sub) {
      const subParams = cbParseKv(sub);
      const period = subParams.period || "ft";
      /* a line of the whole game says "ft", or "ot" and "ft"; any other period is another market */
      const periods = String(sub || "").split("&").filter(function (x) { return x.indexOf("period=") === 0; }).map(function (x) { return x.slice(7); });
      if (cfg.group !== "quarter_total" && periods.length && (periods.indexOf("ft") < 0 || periods.some(function (p) { return p !== "ft" && p !== "ot"; }))) return;
      let quarterNr = null;
      if (cfg.group === "quarter_total") {
        const qm = /^q([1-4])$/.exec(period);
        if (!qm) return;
        quarterNr = Number(qm[1]);
      }
      const subData = submarkets[sub] || {};
      const selections = Array.isArray(subData.selections) ? subData.selections : [];
      const anyEnabled = selections.some(function (s) { return s && (!s.status || s.status === "SELECTION_ENABLED"); });
/* LOCKED NOTE #19: chosen by the owner, see LOCKED-NOTES.md. */
      const useSuspended = !anyEnabled && selections.some(function (s) { return s && s.status === "SELECTION_DISABLED"; });
      const lines = {};
      selections.forEach(function (s) {
        if (!s) return;
        if (useSuspended ? s.status !== "SELECTION_DISABLED" : (s.status && s.status !== "SELECTION_ENABLED")) return;
        const price = cbNum(s.price);
        if (!useSuspended && !(price > 1)) return;
        const p = cbParseKv(s.params);
        let isHome = null;
        if (cfg.group === "team_total") {
          isHome = cbResolveTeamSide(p.team || subParams.team || "", homeKey, awayKey, homeNameKey, awayNameKey);
          if (isHome === null) return;
        }
        let lineKey;
        if (cfg.group === "ml") {
          lineKey = "ml";
        } else if (cfg.group === "hcp") {
          const h = cbLineNum(p.handicap);
          if (!Number.isFinite(h)) return;
          lineKey = "hcp=" + h; /* 5.5 and 5.50 are one line */
        } else {
          const t = cbLineNum(p.total);
          if (!Number.isFinite(t)) return;
          lineKey = "total=" + t;
        }
        const key = (cfg.group === "team_total" ? (isHome ? "H|" : "A|") : "") + lineKey;
        const o = cbOutcome(s.outcome, cfg.group, homeName, awayName);
        if (!o) return;
        if (!lines[key]) lines[key] = { params: p, isHome: isHome, outcomes: [] };
        if (lines[key].outcomes.some(function (oc) { return oc.id === o.id; })) return;
        lines[key].outcomes.push(Object.assign({ id: o.id, desc: o.desc, status: 0, isActive: useSuspended ? 0 : 1 }, !useSuspended && price > 1 ? { paid: price } : null));
        if (!useSuspended) (lines[key].even = lines[key].even || {})[o.id] = 1 / price;
      });
      /* Design: the main line of a market is the most balanced pair while Cloudbet has it open, otherwise the line it
         lists first. The price of an open side goes along as `paid`, for the engine only: no page shows it. */
      const mainOf = {};
      Object.keys(lines).forEach(function (lk) {
        const side = lk.indexOf("|") === 1 ? lk.slice(0, 2) : "", L = lines[lk], ids = {};
        L.outcomes.forEach(function (oc) { ids[oc.id] = 1; });
        if (L.outcomes.length < 2 || Object.keys(ids).length < 2) return;
        const q = Object.values(L.even || {}), gap = q.length === 2 ? Math.abs(q[0] - q[1]) : Infinity;
        if (!mainOf[side] || gap < mainOf[side].gap - 1e-9) mainOf[side] = { L: L, gap: gap };
      });
      Object.values(mainOf).forEach(function (x) { x.L.cbMain = true; });
      Object.keys(lines).forEach(function (lk) {
        const L = lines[lk];
        const distinctOutcomeIds = {};
        L.outcomes.forEach(function (oc) { distinctOutcomeIds[oc.id] = 1; });
        if (L.outcomes.length < 2 || Object.keys(distinctOutcomeIds).length < 2) return;
        let sbId = cfg.sbId;
        const specParts = [];
        if (cfg.group === "ml") {
          specParts.push("");
        } else if (cfg.group === "quarter_total") {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("quarternr=" + quarterNr);
          specParts.push("total=" + L.params.total);
        } else if (cfg.group === "hcp") {
          if (!Number.isFinite(cbLineNum(L.params.handicap))) return;
          specParts.push("hcp=" + L.params.handicap);
        } else {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("total=" + L.params.total);
        }
        if (cfg.group === "team_total") sbId = L.isHome ? "227" : "228";
        out.push({
          id: sbId,
          name: cfg.name,
          desc: cfg.group === "team_total" ? (L.isHome ? homeName : awayName) : cfg.name,
          specifier: specParts.join("&"),
          status: 0,
          group: cfg.group,
          suspended: useSuspended === true,
          cbMain: L.cbMain === true,
          cbKey: mk,
          providerStatus: useSuspended ? "SELECTION_DISABLED" : "SELECTION_ENABLED",
          outcomes: L.outcomes
        });
      });
    });
  });
  return out;
}
/* END LOCKED INPUT */
