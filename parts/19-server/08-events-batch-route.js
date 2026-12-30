/* PART of new-worker.js. */
var CB_BATCH_MAX_IDS = 15;
/* LOCKED INPUT cbEventsBatchRoute: owner order, do not change. */
async function cbEventsBatchRoute(request, url, env) {
  const seen = {}, ids = [];
  String(url.searchParams.get("ids") || "").split(",").forEach(function (x) {
    const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(x || "").trim());
    if (m && !seen[m[1]] && ids.length < CB_BATCH_MAX_IDS) { seen[m[1]] = 1; ids.push(m[1]); }
  });
  if (!ids.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + CB_BATCH_MAX_IDS }, 400, BB_SPORTY_CORS);
  const fresh = url.searchParams.get("fresh") === "1";
  const t0 = Date.now(), events = {}, missing = String(url.searchParams.get("ids") || "").split(",").map(function (x) { return x.trim(); }).filter(function (x, i, all) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return x && all.indexOf(x) === i && (!m || ids.indexOf(m[1]) < 0); }).map(function (x) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return m ? "sr:match:" + m[1] : x; });
  let next = 0;
  async function one(id) {
    const u = new URL(url.toString());
    u.pathname = "/sporty/event";
    u.search = "?id=" + id + (fresh ? "&fresh=1" : "");
    let timer = null;
    const ends = new AbortController();
    try {
      const res = await Promise.race([
        cbEventRoute(request, u, env, ends.signal),
        new Promise(function (r) { timer = setTimeout(function () { r(null); ends.abort(); }, 9000); })
      ]);
      if (!res || res.status !== 200) { missing.push("sr:match:" + id); return; }
      const body = await res.json();
      if (body && body.ok && body.data && Array.isArray(body.data.markets)) events["sr:match:" + id] = body; else missing.push("sr:match:" + id);
    } catch (_e) {
      missing.push("sr:match:" + id);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function worker() { while (next < ids.length) { const id = ids[next++]; await one(id); } }
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "cloudbet", events: events, missing: missing, count: Object.keys(events).length, durationMs: Date.now() - t0, at: Date.now() }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */

var LIVE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-User, X-Engine-Proxy-Token",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing",
  "Access-Control-Max-Age": "86400"
};
var LIVE_NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0"
};
function liveJson(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8" },
      LIVE_CORS,
      LIVE_NO_STORE,
      extra || {}
    )
  });
}
/* LOCKED INPUT bbSportyRoute: owner order, do not change. */
async function bbSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p === "/sporty/catalog") return cbCatalogRoute(request, url, env);
  if (p === "/sporty/booking") return bbSportyBookingRoute(request, url, env);
  if (p === "/sporty/book") return ihBookTranslated(request, env);
  if (p === "/sporty/cache-status") return sbCacheStatusRoute(request, url, env);
  if (p !== "/sporty/list" && p !== "/sporty/event" && p !== "/sporty/events") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  if (p === "/sporty/list") return cbListRoute(request, url, env);
  if (p === "/sporty/events") return cbEventsBatchRoute(request, url, env);
  return cbEventRoute(request, url, env);
}
/* END LOCKED INPUT */


var TK3_PREFIX = "tk3:";

var TK3_CHUNK_ID_RE = /^[ar]:\d{4}-\d{2}-\d{2}$/;
var TK3_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function tk3Key(user, part) {
  return TK3_PREFIX + user + ":" + part;
}
/* the 31st of February is no day */
function tk3RealDay(d) { const t = Date.parse(d + "T00:00:00Z"); return isFinite(t) && new Date(t).toISOString().slice(0, 10) === d ? d : "0000-00-00"; }
function tk3Day(p) {
  const s = String(p && (p.createdAt || p.eventDate) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s))
    return tk3RealDay(s.slice(0, 10));
  const t = Date.parse(s);
  return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
function tk3IsSettled(p) {
  const st = String(p && p.resultStatus || "").toLowerCase();
  return st !== "" && st !== "pending";
}
function tk3PickKey(p) {
  if (!p)
    return "";
  if (p.pickId)
    return String(p.pickId);
  return String(p.signature || "");
}
function tk3Stamp(p) {
  return Date.parse(p && p.updatedAt || "") || Date.parse(p && p.settledAt || "") || Date.parse(p && p.createdAt || "") || Date.parse(p && p.eventDate || "") || 0;
}
function tk3Prefer(cur, inc) {
  if (!cur)
    return inc;
  if (!inc)
    return cur;
  const cs = tk3IsSettled(cur), is = tk3IsSettled(inc);
  const opened = (p) => Date.parse(p.manualReopenedAt || "") || 0, byHand = (p) => Math.max(Date.parse(p.manualSettledAt || "") || 0, opened(p));
  const settledAt = (p) => Math.max(Date.parse(p.settledAt || "") || 0, Date.parse(p.manualSettledAt || "") || 0);
  if (cs && !is)
    return opened(inc) > settledAt(cur) ? inc : cur;
  if (is && !cs)
    return opened(cur) > settledAt(inc) ? cur : inc;
  const cm = byHand(cur), im = byHand(inc);
  if ((cm || im) && cm !== im)
    return im > cm ? inc : cur;
  const ct = tk3Stamp(cur), it = tk3Stamp(inc);
  return it >= ct ? inc : cur;
}
function tk3IsTomb(p, tombSet) {
  if (!tombSet || !tombSet.size || !p)
    return false;
  return p.pickId && tombSet.has(String(p.pickId)) || p.signature && tombSet.has(String(p.signature));
}
function tk3ChunkMeta(picks, text, rev) {
  let w = 0, l = 0, pu = 0, pend = 0;
  for (const p of picks) {
    const st = String(p.resultStatus || "").toLowerCase();
    if (st === "win")
      w++;
    else if (st === "loss")
      l++;
    else if (st === "push")
      pu++;
    else if (!tk3IsSettled(p))
      pend++;
  }
  return { rev, n: picks.length, w, l, p: pu, pend, b: text.length };
}
function tk3StatsFromManifest(m) {
  const s = { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 };
  for (const id in m.chunks || {}) {
    const c = m.chunks[id];
    s.total += c.n;
    s.wins += c.w;
    s.losses += c.l;
    s.pushes += c.p;
    s.pending += c.pend;
    if (id.startsWith("r:"))
      s.settled += c.n;
  }
  return s;
}
function tk3EmptyManifest() {
  return { v: 3, rev: 0, updatedAt: null, stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 }, chunks: {}, snaps: {}, tomb: [] };
}
function tk3Lean(p) {
  const o = {};
  for (const k in p) {
    if (k === "snapshot")
      continue;
    if (k.charCodeAt(0) === 95 && k !== "_hasSnap")
      continue;
    o[k] = p[k];
  }
  return o;
}


var TK3_FIRST_WRITE_WILDCARD = true;
function r2KvAdapter(r2, prefix) {
  const p = prefix || "";
  return {
    async get(key, opts) {
      const obj = await r2.get(p + key);
      if (obj) {
        if (opts && opts.type === "json")
          return await obj.json();
        if (opts && opts.type === "stream")
          return obj.body;
        if (opts && opts.type === "arrayBuffer")
          return await obj.arrayBuffer();
        return await obj.text();
      }
      return null;
    },
    async getVersioned(key) {
      const obj = await r2.get(p + key);
      if (!obj)
        return null;
      return { text: await obj.text(), etag: obj.etag };
    },
    async putIf(key, value, etag) {
      const onlyIf = etag ? { etagMatches: etag } : TK3_FIRST_WRITE_WILDCARD ? { etagDoesNotMatch: "*" } : null;
      const res = await r2.put(p + key, value, onlyIf ? { onlyIf } : void 0);
      return !!res;
    },
    async put(key, value) {
      return await r2.put(p + key, value);
    },
    async delete(key) {
      return await r2.delete(p + key);
    }
  };
}
var TRACKER_STATE_PREFIX = "tracker_state_v2:";
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Content-Encoding, X-Content-SHA256, X-Tracker-User, X-Engine-User, X-Engine-Proxy-Token, X-Engine-Call-Site, Accept",
  "Access-Control-Max-Age": "86400"
};
var TRACKER_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  Vary: "X-Engine-User"
};
var TRACKED_PICKS_LIMIT = 500;
var TRACKER_ARCHIVED_LIMIT = 2e3;
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}
function textResponse(text, status = 200, extraHeaders = {}) {
  return new Response(text, {
    status,
    headers: {
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

function cloneDefaultTrackerState() {
  return {
    activePicks: [],
    archivedPicks: [],
    stats: {
      total: 0,
      settled: 0,
      wins: 0,
      losses: 0,
      pushes: 0
    },
    updatedAt: null
  };
}
function sanitizeTrackerUser(raw) {
  const value = String(raw || "").trim();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(value))
    return null;
  return value;
}
function getTrackerStateKey(userKey) {
  return `${TRACKER_STATE_PREFIX}${userKey}`;
}
function normalizeTeamName(value) {
  const s = String(value || "").toLowerCase().replace(/[øæœßłđðþı]/g, c => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, " ")
    .replace(/\ba&m\b/g, "a and m").replace(/&/g, " and ").replace(/[.''()<>&"]/g, "").replace(/\bsaint\b/g, "st").replace(/\s+/g, " ").trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : "";
}
/* the line of a pick in its name: the exact one it was opened with, the same as in the app, so 5.25 and 5.5 stay two picks */
function trackedLine(pick) { const l = pick == null ? null : pick.openLine != null && pick.openLine !== "" && Number.isFinite(Number(pick.openLine)) ? pick.openLine : pick.line; return l == null || l === "" || !Number.isFinite(Number(l)) ? "noline" : String(Number(l)); }
function normalizeModelVersion(value) {
  return String(value || "").trim() || "unknown";
}
function makeTrackedMatchupKey(pick) {
  const home = normalizeTeamName(pick?.homeTeam || "");
  const away = normalizeTeamName(pick?.awayTeam || "");
  if (!home && !away)
    return "";
  return [home, away].sort().join(" vs ");
}
