/* PART of new-worker.js. */
/* Design (owner, 1 Jan 2027): lines come from Bangbet only; SportyBet
   supplies only its market catalogue for the check before predicting.
   The list of games is Bangbet's list and SportyBet's stored one put
   together, each game once: both use the same number for a game. */
var IH_GAMES_KEY = "ih-books/v1/list.json", IH_GAMES_TTL_MS = 4 * 60e3, IH_GAMES_MEM = null, IH_GAMES_PAGE = 100, IH_LINES_MAX_IDS = 15;
/* a game that is opened is asked for now; a copy of the last minute is good enough. Many games at once: a copy of the last five minutes */
var IH_LINES_YOUNG_MS = 60e3, IH_LINES_MANY_MS = 10 * 60e3;
function ihBookAsk() { return { fetch: function (u, o) { return fetch(u, Object.assign({ signal: AbortSignal.timeout(7000) }, o)); } }; }
async function ihGames(env) {
  const now = Date.now(), idx = await ihsRead(env, "index.json"), all = await booksMeta(env, now);
  const ver = [idx ? idx.newestAt || idx.at : 0, idx ? idx.n : 0, all.bangbet ? all.bangbet.listAt || 0 : 0].join(":");
  const fits = function (x) { return x && x.ver === ver && now - x.at >= 0 && now - x.at < IH_GAMES_TTL_MS; };
  if (fits(IH_GAMES_MEM)) return IH_GAMES_MEM;
  const kept = await ihReadJson(env.BRAIN_BUCKET, IH_GAMES_KEY).catch(function () { return null; });
  if (fits(kept)) return IH_GAMES_MEM = kept;
  const snap = idx ? await ihsRead(env, "snap.json") : null;
  const games = joinGames(all, snap && snap.events, now).filter(function (g) { return !ihsBlocked(g.cn, g.tn) && !BOOKS_BLOCKED.test(g.cn + " " + g.tn); });
  const made = { ver: ver, at: now, sbAt: idx ? Number(idx.newestAt || idx.at) || 0 : 0, bbAt: all.bangbet ? Number(all.bangbet.listAt) || 0 : 0, games: games };
  if (games.length) { IH_GAMES_MEM = made; try { await env.BRAIN_BUCKET.put(IH_GAMES_KEY, JSON.stringify(made), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {} }
  return made;
}
function ihGameEvent(g) {
  const id = "sr:match:" + g.id, tid = g.t ? "sr:tournament:" + g.t : g.tn;
  return { eventId: id, sbEventId: id, homeTeamName: String(g.home || ""), awayTeamName: String(g.away || ""), homeTeamId: g.hi ? "sr:competitor:" + g.hi : "", awayTeamId: g.ai ? "sr:competitor:" + g.ai : "",
    estimateStartTime: g.at, startTime: new Date(g.at).toISOString(), status: 0, provider: "bangbet-lines", sport: { id: IHS_SPORT, name: "Ice Hockey" }, sportId: IHS_SPORT,
    category: { id: g.c ? "sr:category:" + g.c : "", name: g.cn }, tournament: { id: tid, name: g.tn }, __tid: tid, __tn: g.tn, __tcat: g.cn, __tsport: "Ice Hockey", from: g.from };
}
async function ihGamesList(url, env) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1)), L = await ihGames(env), now = Date.now();
  const all = L.games.filter(function (g) { return g.at > now; }), some = all.slice((page - 1) * IH_GAMES_PAGE, page * IH_GAMES_PAGE), last = page * IH_GAMES_PAGE >= all.length, by = Object.create(null);
  if (!all.length) return bbSportyJson({ ok: false, error: "games_not_ready", detail: "Neither Bangbet's nor SportyBet's list of games is there yet.", provider: "bangbet-lines", retryable: true }, 503, BB_SPORTY_CORS);
  const events = some.map(function (g) { const e = ihGameEvent(g), k = e.__tid + "|" + g.cn; (by[k] = by[k] || { id: e.__tid, name: g.tn, category: e.category, sport: e.sport, events: [] }).events.push(e); return e; });
  const at = Math.max(L.sbAt, L.bbAt), ageMs = Math.max(0, now - at);
  return bbSportyJson({ bizCode: 10000, ok: true, route: "/sporty/list", provider: "bangbet-lines", page: page, pageSize: IH_GAMES_PAGE, totalNum: all.length, eventCount: events.length, hasMore: !last, endOfData: last, partial: false, errors: [], cached: true,
    stale: ageMs > 90 * 60e3, staleAgeMs: ageMs > 90 * 60e3 ? ageMs : 0, readAt: { bangbet: L.bbAt || null, sportybet: L.sbAt || null }, data: { tournaments: Object.keys(by).map(function (k) { return by[k]; }) }, events: events, at: now }, 200, sbCacheHeaders("hit", ageMs, { "X-Sporty-Upstream": "bangbet-lines" }));
}
/* the page knows the boxes by other numbers than the bookmakers: total 225, team totals 227 and 228, each period __qx_p1 to __qx_p3. _rid is the number a bet is booked with */
var IH_PAGE_MARKET = { "18": "225", "19": "227", "20": "228" };
function ihPageMarkets(markets) {
  const out = [];
  (markets || []).forEach(function (m) {
    const id = String(m.id), nr = id === "446" ? (/(?:^|[|&])periodnr=([1-3])(?:$|[|&])/.exec(String(m.specifier || "")) || [])[1] : ""; if (nr === undefined) return;
    const to = nr ? "__qx_p" + nr : IH_PAGE_MARKET[id] || id; out.push(to === id ? m : Object.assign({}, m, { id: to, _rid: id }));
  });
  return out;
}
/* SportyBet's stored copy of one game, with the time it was read */
async function ihSportyGame(env, n) {
  const idx = await ihsRead(env, "index.json"), all = idx && await ihsRead(env, "ev-" + ihsBucket(n) + ".json"), e = all && all["sr:match:" + n];
  return e ? { ev: e, at: ihsReadAt(idx, e) } : null;
}
/* the lines of one game, or null when nobody knows it. live: a bookmaker may be asked now */
async function ihGameLines(env, n, maxAge, live) {
  const now = Date.now(), L = await ihGames(env); let id = n, g = L.games.find(function (x) { return x.id === id; });
  if (!g) { const M = await sridMapLoad(env).catch(function () { return null; }), to = srIdNum(M && sridMapGet(M, n)); if (to && to !== n) { id = to; g = L.games.find(function (x) { return x.id === id; }); } } /* a number from before 30 December 2026 */
  if (g && !(g.at > now)) return null;
  const copies = live ? await booksNow(env, ihBookAsk(), id, now, maxAge) : await booksRead(env, id, now), own = await ihSportyGame(env, id).catch(function () { return null; });
  if (own && Number(own.ev.estimateStartTime) > now) copies.push(sportyCopy(own.ev, own.at));
  if (!g && copies.length) { const c = copies[0], i = String(c.league || "").indexOf(" - "); g = { id: id, at: c.start, home: c.home, away: c.away, hi: "", ai: "", t: "", tn: i > 0 ? c.league.slice(i + 3) : String(c.league || ""), c: "", cn: i > 0 ? c.league.slice(0, i) : "", from: c.book }; }
  if (!g || !(g.at > now)) return null;
  const data = ihGameEvent(g), J = joinLines(copies, { home: data.homeTeamName, away: data.awayTeamName }, Date.now(), true), at = J ? J.at : now;
  data.markets = J ? ihPageMarkets(J.markets) : [];
  const ownCopy = own ? sportyCopy(own.ev, own.at) : null;
  data.catalogue = J ? J.catalogue : ownCopy ? [...new Set([...Object.keys(ownCopy.p || {}), ...Object.keys(ownCopy.shut || {})].map(function (k) { return k.split("|")[0]; }))] : null;
  data.catalogueAt = J ? J.catalogueAt : own ? own.at : null;
  return { bizCode: 10000, ok: true, route: "/sporty/event", provider: "bangbet-lines", data: data, markets: data.markets, sbEventId: data.sbEventId, requestedId: "sr:match:" + n, marketsUnavailable: !data.markets.length, stale: false, staleAgeMs: 0,
    quoteAgeMs: Math.max(0, Date.now() - at), quoteFetchedAt: at, lead: J ? J.leadName : "", books: J ? J.books : {}, confirm: J ? J.confirm : null, at: Date.now() };
}
async function ihLinesOne(url, env) {
  const raw = String(url.searchParams.get("id") || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
  if (!m) return bbSportyJson({ ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345" }, 400, BB_SPORTY_CORS);
  const body = await ihGameLines(env, m[1], url.searchParams.get("fresh") === "1" ? 15e3 : IH_LINES_YOUNG_MS, true);
  return body ? bbSportyJson(body, 200, BB_SPORTY_CORS) : bbSportyJson({ ok: false, error: "event_not_available", eventId: raw, retryable: true }, 404, BB_SPORTY_CORS);
}
async function ihLinesMany(url, env) {
  const asked = [], seen = {}, missing = [], events = {};
  String(url.searchParams.get("ids") || "").split(",").forEach(function (v) {
    const t = String(v || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(t); if (!t || m && seen[m[1]]) return;
    if (m && asked.length < IH_LINES_MAX_IDS) { seen[m[1]] = 1; asked.push(m[1]); } else { const k = m ? "sr:match:" + m[1] : t.slice(0, 40); if (missing.indexOf(k) < 0 && missing.length < 60) missing.push(k); } /* numbers that were not asked are told as missing */
  });
  if (!asked.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + IH_LINES_MAX_IDS }, 400, BB_SPORTY_CORS);
  const left = asked.slice();
  await Promise.all([1, 2, 3, 4, 5].map(async function () { while (left.length) { const n = left.shift(), body = await ihGameLines(env, n, IH_LINES_MANY_MS, true).catch(function () { return null; }); if (body && body.markets.length) events["sr:match:" + n] = body; else missing.push("sr:match:" + n); } }));
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "bangbet-lines", events: events, missing: missing, count: Object.keys(events).length, at: Date.now() }, 200, BB_SPORTY_CORS);
}
