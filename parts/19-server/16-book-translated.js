/* PART of new-worker.js. */

var SRID_PREFIX = "srid/v1/", SRID_DAY_TTL_MS = 3 * 3600e3, SRID_MEM = {};
/* LOCKED INPUT sridCompact: owner order, do not change. */
function sridCompact(js) {
  return srmFlatten(js).map(function (g) {
    const t = function (x) { x = x || {}; return { name: x.name || "", mediumname: x.mediumname || "", nickname: x.nickname || "", abbr: x.abbr || "" }; };
    return { _id: g._id, _dt: { uts: Number(g._dt && g._dt.uts) || 0 }, __w: !!g.__w, teams: { home: t(g.teams.home), away: t(g.teams.away) } };
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridDay: owner order, do not change. */
async function sridDay(env, sport, date, maxAgeMs) {
  const key = sport + "-" + date, now = Date.now(), mem = SRID_MEM[key];
  const old = maxAgeMs > 0 ? maxAgeMs : SRID_DAY_TTL_MS;
  if (mem && now - mem.at < 10 * 60e3 && !(maxAgeMs > 0 && now - Number(mem.read || 0) >= old)) return mem.games;
  let stored = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(SRID_PREFIX + "day-" + key + ".json") : null; stored = o ? JSON.parse(await o.text()) : null; } catch (_e) { stored = null; }
  if (stored && Array.isArray(stored.games) && now - Number(stored.at || 0) < old) { SRID_MEM[key] = { at: now, read: Number(stored.at) || 0, games: stored.games }; return stored.games; }
  try {
    const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/" + sport + "/" + date + "/1", { headers: { Accept: "application/json" } } );
    if (r.ok) {
      const games = sridCompact(await r.json());
      if (games.length) {
        try { await env.BRAIN_BUCKET.put(SRID_PREFIX + "day-" + key + ".json", JSON.stringify({ at: now, games: games }), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {}
        SRID_MEM[key] = { at: now, read: now, games: games }; return games;
      }
    }
  } catch (_f) {}
  const g = stored && Array.isArray(stored.games) ? stored.games : [];
  SRID_MEM[key] = { at: now - 9 * 60e3, games: g };
  return g;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolve: owner order, do not change. */
async function sridResolve(env, sport, home, away, startMs, maxAgeMs) {
  startMs = Number(startMs);
  if (!(startMs > 0) || !home || !away) return null;
  const d = new Date(startMs), day = d.toISOString().slice(0, 10), dates = [day], h = d.getUTCHours();
  if (h < 3) dates.push(new Date(startMs - 86400e3).toISOString().slice(0, 10));
  if (h >= 21) dates.push(new Date(startMs + 86400e3).toISOString().slice(0, 10));
  let games = [];
  for (const dt of dates) games = games.concat(await sridDay(env, sport, dt, maxAgeMs));
  const r = srmFind(games, home, away, startMs);
  return r ? "sr:match:" + r.id : null;
}
/* END LOCKED INPUT */
var SRID_SPORT = "4";
var LIST_PAGE_TTL_MS = 4 * 60e3, LIST_PAGE_PREFIX = "ih-cb-list/v1/", LIST_MEM = {}, SNAPNAME_MEM = null;
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_NEW_PER_BUILD = 35, SRID_MISS_RETRY_MS = 45 * 60e3, SRID_MAP_KEEP_MS = 5 * 86400e3;
/* LOCKED INPUT srIdNum: owner order, do not change. */
function srIdNum(id) { const m = /(\d{1,12})$/.exec(String(id || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapLoad: owner order, do not change. */
async function sridMapLoad(env, maxAgeMs) {
  const now = Date.now();
  if (SRID_MAP_MEM && now - SRID_MAP_MEM.loadedAt < (maxAgeMs == null ? 60e3 : maxAgeMs)) return SRID_MAP_MEM;
  let map = {};
  let bad = false; try { const js = env && env.BRAIN_BUCKET ? await ihReadJson(env.BRAIN_BUCKET, SRID_MAP_KEY) : null; if (js && js.map && typeof js.map === "object") map = js.map; } catch (_e) { bad = true; }
  if (SRID_MAP_MEM && SRID_MAP_MEM.map) for (const k of Object.keys(SRID_MAP_MEM.map)) { const a = SRID_MAP_MEM.map[k], b = map[k]; if (!b || Number(a.at) > Number(b.at)) map[k] = a; }
  SRID_MAP_MEM = { loadedAt: bad ? 0 : now, map: map, rev: null, bad: bad };
  return SRID_MAP_MEM;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapSave: owner order, do not change. */
async function sridMapSave(env, M) {
  if (M.bad) return; /* the stored list could not be read: nothing is written over it */
  try {
    const now = Date.now(), young = function (v) { return v && now - Number(v.at || 0) < SRID_MAP_KEEP_MS; }, keep = {};
    for (const k of Object.keys(M.map)) if (young(M.map[k])) keep[k] = M.map[k];
    M.map = keep; M.rev = null;
    /* another run may have saved in the meantime: its matches are put in too, and the file is only written over the one that was read */
    for (let i = 0; i < 4; i++) {
      const o = await env.BRAIN_BUCKET.get(SRID_MAP_KEY), old = o ? JSON.parse(await o.text()) : null, out = {};
      if (old && old.map && typeof old.map === "object") for (const k of Object.keys(old.map)) if (young(old.map[k])) out[k] = old.map[k];
      for (const k of Object.keys(keep)) { const v = keep[k]; if (!v.job && !(out[k] && Number(out[k].at) > Number(v.at))) out[k] = v; }
      const done = await env.BRAIN_BUCKET.put(SRID_MAP_KEY, JSON.stringify({ v: 1, at: now, map: out }), Object.assign({ httpMetadata: { contentType: "application/json" } }, o && o.etag ? { onlyIf: { etagMatches: o.etag } } : !o ? { onlyIf: { etagDoesNotMatch: "*" } } : {}));
      if (done !== null) return;
    }
  } catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapReverse: owner order, do not change. */
function sridMapReverse(M) { if (!M.rev) { M.rev = {}; for (const k of Object.keys(M.map)) { const sb = srIdNum(M.map[k] && M.map[k].sb); if (sb) M.rev[sb] = k; } } return M.rev; }
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) { const v = M && M.map[srIdNum(cbId)]; if (!v) return undefined; if (v.sb) return v.sb; return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined; }
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolveCached: owner order, do not change. */
async function sridResolveCached(env, cbId, home, away, startMs) {
  const M = await sridMapLoad(env), got = sridMapGet(M, cbId);
  if (got !== undefined) return got;
  const sb = await sridResolve(env, SRID_SPORT, home, away, startMs).catch(function () { return null; });
  M.map[srIdNum(cbId)] = { sb: sb || null, at: Date.now() }; M.rev = null;
  await sridMapSave(env, M);
  return sb || null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridCloudbetIdFor: owner order, do not change. */
async function sridCloudbetIdFor(env, sbId) {
  const n = srIdNum(sbId); if (!n) return "";
  let M = await sridMapLoad(env), cb = sridMapReverse(M)[n];
  if (!cb) { M = await sridMapLoad(env, 0); cb = sridMapReverse(M)[n]; }
  return cb || "";
}
/* END LOCKED INPUT */
var IH_CB_TO_SB_MARKET = { "225": "18", "227": "19", "228": "20", "219": "406", "223": "410" };
/* LOCKED INPUT ihSridTagBody: owner order, do not change. */
async function ihSridTagBody(js, env, later) {
  try {
    const d = js && js.data;
    if (!d) return js;
    (d.markets || js.markets || []).forEach(function (m) { if (m && m._rid == null && IH_CB_TO_SB_MARKET[String(m.id)]) m._rid = IH_CB_TO_SB_MARKET[String(m.id)]; });
    if (Array.isArray(js.markets) && js.markets !== d.markets) js.markets.forEach(function (m) { if (m && m._rid == null && IH_CB_TO_SB_MARKET[String(m.id)]) m._rid = IH_CB_TO_SB_MARKET[String(m.id)]; });
    if (!d.sbEventId) {
      /* Design: an id not matched yet is matched after the answer; the booking route matches it itself when needed */
      const known = sridMapGet(await sridMapLoad(env), d.eventId), match = function () { return sridResolveCached(env, d.eventId, d.homeTeamName, d.awayTeamName, d.estimateStartTime); };
      if (known === undefined && later) later(match());
      const id = known !== undefined ? known : later ? null : await match();
      if (id) { d.sbEventId = id; js.sbEventId = id; }
      js.sbEventIdFrom = id ? "sportradar" : "none";
    }
  } catch (_e) {}
  return js;
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihSridTagResponse: owner order, do not change. */
async function ihSridTagResponse(resp, path, env, later) {
  try {
    if (!resp || resp.status !== 200) return resp;
    const js = await resp.clone().json();
    if (!js || /sportybet/.test(String(js.provider || "")) && path === "/sporty/event") return resp;
    if (path === "/sporty/event") await ihSridTagBody(js, env, later);
    else if (js.events) for (const k of Object.keys(js.events)) { const e = js.events[k]; if (e && !/sportybet/.test(String(e.provider || ""))) await ihSridTagBody(e, env, later); }
    else return resp;
    const h = new Headers(resp.headers); h.delete("Content-Length");
    return new Response(JSON.stringify(js), { status: 200, headers: h });
  } catch (_e) { return resp; }
}
/* END LOCKED INPUT */
/* Design: a leg marked sr carries the game's Sportradar id, which is SportyBet's own id, so nothing has to be looked up */
const IH_BOOK_OUTCOME = { "410": { "1": "1714", "2": "1715" }, "406": { "1": "4", "2": "5" } };
async function ihBookTranslated(request, env) {
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (Cloudbet's) is then found by them, and never sent to SportyBet as it is: SportyBet
     refuses the whole slip for one such number. */
  const byTeams = function (s) { const start = Number(s && s.start), h = String(s && s.home || ""), a = String(s && s.away || ""); return h && a && start > 0 ? sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; }) : null; };
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; }); if (slip === null) return bbBookJson({ error: "body_too_large" }, 413);
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip });
  try { body = JSON.parse(slip); } catch (_e) { return bbSportyBookRoute(request, env); }
  if (!body || !Array.isArray(body.selections) || body.selections.length > MAX_BOOK_SELECTIONS) return bbSportyBookRoute(request, env);
  const keep = [], dropped = [], cache = {}; let changed = 0;
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); if ("home" in sel || "away" in sel || "start" in sel) { delete sel.home; delete sel.away; delete sel.start; changed++; }
    if (IH_CB_TO_SB_MARKET[String(sel.marketId)]) { sel.marketId = IH_CB_TO_SB_MARKET[String(sel.marketId)]; changed++; }
    const oc = (IH_BOOK_OUTCOME[String(sel.marketId)] || {})[String(sel.outcomeId)]; if (oc) { sel.outcomeId = oc; changed++; }
    if ("sr" in sel) { const own = sel.sr === true; delete sel.sr; changed++; if (own) { keep.push(sel); continue; } }
    const m = /(\d{1,12})$/.exec(String(sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      let to = "keep";
      const snap = await ihsSnapEvent(env, id).catch(function () { return { status: 0 }; });
      const known = snap.status === 200 ? undefined : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const isSb = snap.status === 200 || known !== undefined ? false : !!(await sridCloudbetIdFor(env, id).catch(function () { return ""; }));
      if (known) to = known;
      else if (snap.status !== 200 && !isSb) {
        const cb = await cbFetch(env, "/events/" + id, cbCacheKey("event", id), CB_EVENT_FRESH_MS, CB_STALE_MS).catch(function () { return { error: "x" }; });
        const ev = cb && !cb.error && cb.body && cb.body.home ? cb.body : null;
        if (ev) to = await sridResolveCached(env, id, ev.home && ev.home.name, ev.away && ev.away.name, Date.parse(ev.cutoffTime || ev.startTime || "")).catch(function () { return null; }) || await byTeams(sel0) || "drop";
        else to = await byTeams(sel0) || (cb && cb.error && cb.error !== "missing_cloudbet_key" && Number(cb.status) !== 404 ? "drop" : "keep");
      }
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet id found for this Cloudbet game" });
    else { sel.eventId = cache[id]; keep.push(sel); changed++; }
  }
  if (!keep.length) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: dropped }, 422, BB_SPORTY_CORS);
  if (!changed && !dropped.length) return bbSportyBookRoute(request, env);
  const res = await bbSportyBookRoute(new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), env);
  try { const js = await res.clone().json(); js.dropped = dropped; js.translated = changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}

/* LOCKED NOTE #1: chosen by the owner, see LOCKED-NOTES.md. */
/* Design (owner's order of 24 Dec 2026): Cloudbet is the source of fixtures and lines and is never made to wait. SportyBet's copy of a game is used only when Cloudbet has no line for it, and for a market
   Cloudbet does not list while the copy is at most SB_OVER_CB_MS old; a game is never hidden because SportyBet does not list it. SportyBet is asked for one page every 30 minutes. */
/* Design: SportyBet may slow its answers down for an hour or two; the list keeps the last lines it read, and opening a game reads fresh ones. */
var SB_FRESH_MS = 45 * 60e3, SB_LIST_KEEP_MS = 3 * 3600e3, SB_OVER_CB_MS = 90 * 60e3, LIST_PAGE_STALE_MS = 2 * 3600e3;
var IHS_SERVE_MAP = { "18": "225", "19": "227", "20": "228" };
var IHS_SERVE_DROP = { "1": 1, "16": 1, "412": 1, "219": 1, "223": 1, "225": 1, "227": 1, "228": 1 };
/* LOCKED INPUT ihsServeMarkets: owner order, do not change. */
function ihsServeMarkets(markets) {
  const out = [];
  (markets || []).forEach(function (m) {
    if (!m || m.id == null) return;
    const id = String(m.id);
    if (IHS_SERVE_DROP[id]) return;
    let sid = IHS_SERVE_MAP[id] || id;
    if (id === "446") { const pm = /(?:^|[|&])periodnr=([1-3])(?:$|[|&])/.exec(String(m.specifier || "")); if (!pm) return; sid = "__qx_p" + pm[1]; }
    const o = Object.assign({}, m, { id: sid, provider: "sportybet-snapshot", outcomes: (m.outcomes || []).map(function (x) { const y = Object.assign({}, x); delete y.odds; return y; }) });
    if (sid !== id) o._rid = id;
    if (id === "410") { o.fullDesc = o.desc; o.desc = o.name = "Handicap"; }
    out.push(o);
  });
  return out;
}
/* END LOCKED INPUT */
/* the markets of one game: Cloudbet's own, and from SportyBet's copy those it does not list. A market of one side only when both write the teams in the same order */
function ihsFillMarkets(own, more, ageMs, sameOrder) {
  if (!(own || []).length || !(ageMs <= SB_OVER_CB_MS)) return own || [];
  const have = new Set(own.map(function (m) { return String(m && m.id); }));
  return own.concat((more || []).filter(function (m) { return m && !have.has(String(m.id)) && (sameOrder || /^(225|__qx_p[1-3])$/.test(String(m.id))); }));
}
/* LOCKED INPUT ihsReadAt: owner order, do not change. */
function ihsReadAt(idx, e) { return Number(e && e.pgAt) || Number(idx && idx.pageAt && e && idx.pageAt[e.pg]) || Number(idx && idx.at) || 0; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsSnapEvent: owner order, do not change. */
async function ihsSnapEvent(env, rawId, now, memo) {
  const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(rawId || ""));
  if (!m) return { status: 400, miss: true };
  const read = function (k) { if (!memo) return ihsRead(env, k); return memo[k] || (memo[k] = ihsRead(env, k)); };
  const id = "sr:match:" + m[1], idx = await read("index.json");
  if (!idx) return { status: 503, miss: true, ready: false };
  const all = await read("ev-" + ihsBucket(m[1]) + ".json"), e = all && all[id];
  now = now || Date.now();
  if (!e || !(Number(e.estimateStartTime) > now)) return { status: 404, miss: true, ready: true, partial: !!idx.partial, at: idx.at };
  const readAt = ihsReadAt(idx, e), ageMs = Math.max(0, now - readAt), markets = ihsServeMarkets(e.markets);
  const data = Object.assign({}, e, { markets: markets, tournament: { id: e.__tid, name: e.__tn }, category: { id: e.sport.category.id, name: e.__tcat }, sportId: IHS_SPORT, startTime: new Date(e.estimateStartTime).toISOString() });
  return { status: 200, ageMs: ageMs, fresh: ageMs <= SB_FRESH_MS && markets.length > 0, body: { bizCode: 10000, ok: true, route: "/sporty/event", provider: "sportybet-snapshot", data: data, markets: markets, marketsUnavailable: !markets.length,
    stale: ageMs > 15 * 60e3, staleAgeMs: ageMs > 15 * 60e3 ? ageMs : 0, quoteAgeMs: ageMs, quoteFetchedAt: readAt || now, snapshotAt: readAt, partial: !!idx.partial, at: Date.now() } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsNameKey: owner order, do not change. */
function ihsNameKey(h, a) { const n = function (x) { return String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); }; return n(h) + "|" + n(a); }
/* END LOCKED INPUT */
