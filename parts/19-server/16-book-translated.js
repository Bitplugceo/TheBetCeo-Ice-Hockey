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
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_MISS_RETRY_MS = 45 * 60e3;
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
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) { const v = M && M.map[srIdNum(cbId)]; if (!v) return undefined; if (v.sb) return v.sb; return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined; }
/* END LOCKED INPUT */
/* the numbers the page knows the boxes by, as the bookmakers write them */
var IH_BOOK_MARKET = { "225": "18", "227": "19", "228": "20", "219": "406", "223": "410" };
/* Design: a leg marked sr carries the game's Sportradar id, which is SportyBet's own id, so nothing has to be looked up */
const IH_BOOK_OUTCOME = { "410": { "1": "1714", "2": "1715" }, "406": { "1": "4", "2": "5" } };
async function ihBookTranslated(request, env) {
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (one from before 30 December 2026) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = function (s) { const start = Number(s && s.start), h = String(s && s.home || ""), a = String(s && s.away || ""); return h && a && start > 0 ? sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; }) : null; };
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; }); if (slip === null) return bbBookJson({ error: "body_too_large" }, 413);
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip });
  try { body = JSON.parse(slip); } catch (_e) { return bbSportyBookRoute(request, env); }
  if (!body || !Array.isArray(body.selections) || body.selections.length > MAX_BOOK_SELECTIONS) return bbSportyBookRoute(request, env);
  const keep = [], dropped = [], cache = {}; let changed = 0;
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); if ("home" in sel || "away" in sel || "start" in sel) { delete sel.home; delete sel.away; delete sel.start; changed++; }
    if (IH_BOOK_MARKET[String(sel.marketId)]) { sel.marketId = IH_BOOK_MARKET[String(sel.marketId)]; changed++; }
    const oc = (IH_BOOK_OUTCOME[String(sel.marketId)] || {})[String(sel.outcomeId)]; if (oc) { sel.outcomeId = oc; changed++; }
    if ("sr" in sel) { const own = sel.sr === true; delete sel.sr; changed++; if (own) { keep.push(sel); continue; } }
    const m = /(\d{1,12})$/.exec(String(sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      /* a number of the three bookmakers goes as it is; an older number of the same game is changed into it; else the game is found by its teams. The numbers a game was saved under before
         30 December 2026 lie under 50 million: SportyBet does not know them, and refuses the whole slip for one of them */
      const known = (await ihGames(env).catch(function () { return { games: [] }; })).games.some(function (g) { return g.id === id; }), other = known ? "" : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const to = known ? "keep" : other ? other : await byTeams(sel0) || (Number(id) < 5e7 ? "drop" : "keep");
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet number found for this game" });
    else { sel.eventId = cache[id]; keep.push(sel); changed++; }
  }
  if (!keep.length) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: dropped }, 422, BB_SPORTY_CORS);
  /* what SportyBet said is kept, so a refusal can be explained (worker/book-log.js); our own queue's no is not SportyBet's */
  const note = async function (res) { try { const said = await res.clone().json(); if (said && (said.ok === true || said.bizCode != null)) await bookNote(env.BRAIN_BUCKET, "ih-books/v1/book-log.json", keep, said); } catch (_n) {} return res; };
  if (!changed && !dropped.length) return note(await bbSportyBookRoute(request, env));
  const res = await note(await bbSportyBookRoute(new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), env));
  try { const js = await res.clone().json(); js.dropped = dropped; js.translated = changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}

/* LOCKED INPUT ihsReadAt: owner order, do not change. */
function ihsReadAt(idx, e) { return Number(e && e.pgAt) || Number(idx && idx.pageAt && e && idx.pageAt[e.pg]) || Number(idx && idx.at) || 0; }
/* END LOCKED INPUT */
