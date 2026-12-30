/* PART of new-worker.js. */
/* LOCKED INPUT cbCountryFromCompKey: owner order, do not change. */
function cbCountryFromCompKey(key) {
  const seg = String(key || "").replace(/^ice-hockey-/, "").split("-")[0] || "";
  const map = { usa: "USA", russia: "Russia", sweden: "Sweden", finland: "Finland", czechia: "Czechia", germany: "Germany", switzerland: "Switzerland" };
  if (map[seg]) return map[seg];
  return seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : "International";
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbUtcDate: owner order, do not change. */
function cbUtcDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbAggregate: owner order, do not change. */
async function cbAggregate(env, rawComps, fresh) {
  const comps = cbCanonicalComps(rawComps);
  let partial = false;
  let aggErrors = [];
  const aggKey = cbCacheKey("agg", "all");
  const cached = await sbCacheGet(env, aggKey);
  const cachedAge = cached && cached.at ? Date.now() - cached.at : 0;
  let all = null;
  let staleAgeMs = 0;
  if (!fresh && cached && cached.at && cachedAge > -6e4 && cachedAge < CB_LIST_FRESH_MS) {
    try { all = JSON.parse(cached.text); } catch (_e) {}
    if (!Array.isArray(all)) all = null;
  }
  const usedCache = !!all;
  if (!all) {
    const now = Date.now();
    const dates = [cbUtcDate(now - 864e5), cbUtcDate(now), cbUtcDate(now + 864e5), cbUtcDate(now + 2 * 864e5)];
    const results = await Promise.all(dates.map(function (d) {
      return cbFetch(env, "/fixtures?sport=ice_hockey&date=" + d, cbCacheKey("fx", d), fresh ? 1 : CB_FX_FRESH_MS, CB_STALE_MS);
    }));
    const byComp = Object.create(null);
    const errors = [];
    results.forEach(function (r, ri) {
      if (!r.body || !Array.isArray(r.body.competitions)) {
        errors.push({ date: dates[ri], error: r.error || "unexpected_fixture_shape", detail: r.detail || r.snippet || null });
        return;
      }
      if (r.stale) staleAgeMs = Math.max(staleAgeMs, Number(r.ageMs) || 0);
      r.body.competitions.forEach(function (c) {
        const key = String(c && c.key || "");
        if (!key) return;
        if (!byComp[key]) byComp[key] = { info: c, events: {} };
        (c.events || []).forEach(function (e) {
          if (e && e.id != null) byComp[key].events[String(e.id)] = e;
        });
      });
    });
    const tournaments = [];
    Object.keys(byComp).sort().forEach(function (key) {
      const c = byComp[key];
      const compInfo = {
        compKey: key,
        compName: c.info.name || key,
        catKey: key,
        catName: cbCountryFromCompKey(key)
      };
      const events = [];
      Object.keys(c.events).forEach(function (id) {
        const sbEv = cbEventFromCloudbet(c.events[id], compInfo);
        if (sbEv) events.push(sbEv);
      });
      if (!events.length) return;
      events.sort(cbByStart);
      tournaments.push({
        id: compInfo.compKey,
        name: compInfo.compName,
        category: { id: compInfo.catKey, name: compInfo.catName },
        sport: { id: "sr:sport:4", name: "Ice Hockey" },
        events: events
      });
    });
    if (!tournaments.length && errors.length) {
      if (comps.length) return cbAggregateComps(env, comps);
      const fbAgeMs = Date.now() - Number(cached && cached.at || 0);
      if (cached && cached.text && Number(cached.at) > 0 && Number.isFinite(fbAgeMs) && fbAgeMs >= 0 && fbAgeMs < CB_STALE_MS) {
        try { if (Array.isArray(JSON.parse(cached.text))) return { tournaments: JSON.parse(cached.text), cached: true, stale: true, staleAgeMs: fbAgeMs, ageMs: fbAgeMs, partial: true, errors: errors }; } catch (_e) {}
      }
      return { error: errors[0].error, detail: errors[0].detail, errors: errors, cacheFallback: cached && cached.text ? "expired_or_invalid" : "none" };
    }
    all = tournaments;
    partial = errors.length > 0;
    aggErrors = errors;
    if (!staleAgeMs && !partial) await sbCachePut(env, aggKey, JSON.stringify(all), false);
  }
  const aggCached = usedCache, aggAge = usedCache ? Math.max(0, cachedAge) : 0;
  if (!comps.length) return { tournaments: all, cached: aggCached, ageMs: aggAge, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: partial, errors: aggErrors };
  const want = Object.create(null);
  comps.forEach(function (c) { want[String(c).toLowerCase()] = 1; });
  const filtered = all.filter(function (t) { return want[String(t.id || "").toLowerCase()]; });
  const have = Object.create(null);
  filtered.forEach(function (t) { have[String(t.id || "").toLowerCase()] = 1; });
  const unmatchedComps = comps.filter(function (c) { return !have[String(c).toLowerCase()]; });
  return { tournaments: filtered, cached: aggCached, ageMs: aggAge, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: partial, errors: aggErrors, unmatchedComps: unmatchedComps };
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbAggregateComps: owner order, do not change. */
async function cbAggregateComps(env, rawComps) {
  const comps = cbCanonicalComps(rawComps);
  const tournaments = [];
  const errors = [], unmatchedComps = [];
  let staleAgeMs = 0, ageMs = 0, saved = 0;
  for (const comp of comps) {
    const r = await cbFetch(env, "/competitions/" + encodeURIComponent(comp), cbCacheKey("comp", comp), CB_COMP_FRESH_MS, CB_STALE_MS);
    if (!r.body || !Array.isArray(r.body.events)) {
      errors.push({ comp: comp, error: r.error || "no_events", detail: r.detail || r.snippet || null });
      unmatchedComps.push(comp);
      continue;
    }
    if (r.cached) { saved++; ageMs = Math.max(ageMs, Number(r.ageMs) || 0); }
    if (r.stale) staleAgeMs = Math.max(staleAgeMs, Number(r.ageMs) || 0);
    const d = r.body;
    const compInfo = {
      compKey: d.key || comp,
      compName: d.name || comp,
      catKey: d.category && d.category.key || "",
      catName: d.category && d.category.name || ""
    };
    const events = [];
    for (const e of d.events) {
      const sbEv = cbEventFromCloudbet(e, compInfo);
      if (sbEv) events.push(sbEv);
    }
    if (!events.length) { unmatchedComps.push(comp); continue; }
    events.sort(cbByStart);
    tournaments.push({
      id: compInfo.compKey,
      name: compInfo.compName,
      category: { id: compInfo.catKey, name: compInfo.catName },
      sport: { id: "sr:sport:4", name: "Ice Hockey" },
      events: events
    });
  }
  if (!tournaments.length && errors.length) return { error: errors[0].error, detail: errors[0].detail, errors: errors };
  return { tournaments: tournaments, cached: saved > 0 && saved === comps.length, ageMs: ageMs, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: errors.length > 0, errors: errors, unmatchedComps: unmatchedComps };
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbEventFromCloudbet: owner order, do not change. */
function cbEventFromCloudbet(e, compInfo) {
  const id = String(e && e.id || "");
  if (!/^\d+$/.test(id)) return null;
  const homeName = String(e && e.home && e.home.name || "").trim();
  const awayName = String(e && e.away && e.away.name || "").trim();
  if (!homeName || !awayName) return null;
  if (e.status && String(e.status) !== "TRADING") return null;
  const startRaw = e.startTime || e.cutoffTime || null;
  const startMs = startRaw ? Date.parse(startRaw) : NaN;
  if (!Number.isFinite(startMs)) return null; /* a game without a start is no game to predict */
  return {
    eventId: "sr:match:" + id,
    homeTeamName: homeName,
    awayTeamName: awayName,
    sport: { id: "sr:sport:4", name: "Ice Hockey" },
    sportId: "sr:sport:4",
    category: { id: compInfo.catKey, name: compInfo.catName },
    tournament: { id: compInfo.compKey, name: compInfo.compName },
    estimateStartTime: Number.isFinite(startMs) ? startMs : null,
    startTime: startRaw,
    status: e.status || "TRADING",
    markets: cbMapMarkets(e)
  };
}
/* END LOCKED INPUT */

/* LOCKED INPUT cbCatalogRoute: owner order, do not change. */
async function cbCatalogRoute(request, url, env) {
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed", provider: "cloudbet" }, 405, BB_SPORTY_CORS);
  const sport = String(url.searchParams.get("sport") || "").trim();
  const evId = String(url.searchParams.get("ev") || "").trim();
  const fx = String(url.searchParams.get("fx") || "").trim(), date = String(url.searchParams.get("date") || "").trim();
  if (fx && (!/^[a-z0-9-]{2,40}$/.test(fx) || !/^\d{4}-\d{2}-\d{2}$/.test(date))) return bbSportyJson({ ok: false, error: "fx_and_date_required", provider: "cloudbet" }, 400, BB_SPORTY_CORS);
  const path = fx ? "/fixtures?sport=" + fx + "&date=" + date : evId ? "/events/" + encodeURIComponent(evId) : sport ? "/competitions/" + encodeURIComponent(sport) : "/sports";
  const r = await cbFetch(env, path, cbCacheKey("cat", fx ? "fx-" + fx + "-" + date : evId || sport || "sports"), 0, 0);
  if (r.error) return bbSportyJson({ ok: false, error: r.error, detail: r.detail || null, status: r.status || null, provider: "cloudbet" }, 502, BB_SPORTY_CORS);
  return bbSportyJson({ ok: true, provider: "cloudbet", path: path, cached: !!r.cached, data: r.body }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */

/* LOCKED INPUT cbListRoute: owner order, do not change. */
async function cbListRoute(request, url, env) {
  const t0 = Date.now();
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const compParam = String(url.searchParams.get("comp") || "").trim();
  const comps = compParam ? compParam.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [];
  const agg = await cbAggregate(env, comps, url.searchParams.get("fresh") === "1");
  if (agg.error) {
    return bbSportyJson({ ok: false, error: agg.error, detail: agg.detail || null, errors: agg.errors || [], cacheFallback: agg.cacheFallback || null, provider: "cloudbet" }, agg.error === "missing_cloudbet_key" ? 503 : 502, BB_SPORTY_CORS);
  }
  const flat = [];
  for (const t of agg.tournaments) {
    for (const e of t.events || []) {
      e.__tn = t.name;
      e.__tid = t.id;
      e.__tcat = t.category && t.category.name || "";
      e.__tsport = "Ice Hockey";
      flat.push(e);
    }
  }
  flat.sort(cbByStart);
  const pageSize = 100;
  const start = (page - 1) * pageSize;
  const pageEvents = flat.slice(start, start + pageSize);
  const byComp = Object.create(null);
  for (const e of pageEvents) {
    const k = String(e.__tid || "");
    if (!byComp[k]) {
      const t = agg.tournaments.find(function (x) { return String(x.id) === k; }) || { id: k, name: e.__tn, category: { id: "", name: e.__tcat }, sport: { id: "sr:sport:4", name: "Ice Hockey" } };
      byComp[k] = { id: t.id, name: t.name, category: t.category, sport: t.sport, events: [] };
    }
    byComp[k].events.push(e);
  }
  const body = {
    bizCode: 10000, ok: true, route: "/sporty/list", provider: "cloudbet",
    page: page, pageSize: pageSize, totalNum: flat.length, eventCount: pageEvents.length,
    hasMore: start + pageEvents.length < flat.length, endOfData: pageEvents.length === 0 || start + pageEvents.length >= flat.length,
    partial: !!agg.partial, errors: agg.errors || [], unmatchedComps: agg.unmatchedComps || [],
    cached: !!agg.cached, stale: !!agg.stale, staleAgeMs: Number(agg.staleAgeMs) || 0,
    data: { tournaments: Object.keys(byComp).map(function (k) { return byComp[k]; }) },
    events: pageEvents, at: Date.now(), durationMs: Date.now() - t0
  };
  return bbSportyJson(body, 200, sbCacheHeaders(agg.cached ? "hit" : "miss", agg.cached ? agg.ageMs : 0, { "X-Sporty-Upstream": "cloudbet", "X-Sporty-Store": agg.cached ? "read-hit" : "miss" }));
}
/* END LOCKED INPUT */
/* LOCKED INPUT cbEventRoute: owner order, do not change. */
async function cbEventRoute(request, url, env, stop) {
  const rawId = String(url.searchParams.get("id") || "");
  const m = /^(?:sr:match:)?(\d{1,12})$/.exec(rawId);
  if (!m) return bbSportyJson({ ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345", provider: "cloudbet" }, 400, BB_SPORTY_CORS);
  const id = m[1];
  const fresh = url.searchParams.get("fresh") === "1";
  const cacheKey = cbCacheKey("event", id);
  const out = await cbFetch(env, "/events/" + id, cacheKey, fresh ? 0 : CB_EVENT_FRESH_MS, CB_STALE_MS, stop);
  if (out.error) {
    return bbSportyJson({ ok: false, error: out.error, detail: out.detail || out.snippet || null, provider: "cloudbet" }, out.error === "missing_cloudbet_key" ? 503 : 502, BB_SPORTY_CORS);
  }
  if (out.body && out.body.id != null && String(out.body.id) !== id) return bbSportyJson({ ok: false, error: "cloudbet_other_event", detail: "Cloudbet answered with another game than the one asked for", provider: "cloudbet" }, 502, BB_SPORTY_CORS);
  { const b = out.body || {}, name = function (t) { return !!(t && String(t.name || "").trim()); }; if (!name(b.home) || !name(b.away)) return bbSportyJson({ ok: false, error: "cloudbet_empty_event", detail: "Cloudbet answered without a game", provider: "cloudbet" }, 502, BB_SPORTY_CORS); }
  const ev = out.body || {};
  const markets = cbMapMarkets(ev);
  const compInfo = {
    compKey: ev.competition && ev.competition.key || "",
    compName: ev.competition && ev.competition.name || "",
    catKey: ev.competition && ev.competition.category && ev.competition.category.key || "",
    catName: ev.competition && ev.competition.category && ev.competition.category.name || ""
  };
  const startRaw = ev.startTime || ev.cutoffTime || null;
  const startMs = startRaw ? Date.parse(startRaw) : NaN;
  const data = {
    eventId: "sr:match:" + id,
    homeTeamName: ev.home && ev.home.name || "",
    awayTeamName: ev.away && ev.away.name || "",
    sport: { id: "sr:sport:4", name: ev.sport && ev.sport.name || "Ice Hockey" },
    sportId: "sr:sport:4",
    category: { id: compInfo.catKey, name: compInfo.catName },
    tournament: { id: compInfo.compKey, name: compInfo.compName },
    estimateStartTime: Number.isFinite(startMs) ? startMs : null,
    startTime: startRaw,
    status: ev.status || "TRADING",
    markets: markets
  };
  const quoteAgeMs = Number(out.ageMs) || 0;
  const body = {
    bizCode: 10000, ok: true, route: "/sporty/event", provider: "cloudbet", data: data, markets: markets,
    marketsUnavailable: markets.length === 0, stale: !!out.stale, staleAgeMs: out.stale ? out.ageMs : 0,
    quoteAgeMs: quoteAgeMs, quoteFetchedAt: Date.now() - quoteAgeMs,
    marketKeyDiagnostic: cbClassifyMarketKeys(ev),
    at: Date.now()
  };
  if (url.searchParams.get("rawkeys") === "1") body.rawMarketKeys = Object.keys(ev.markets || {}).sort();
  if (url.searchParams.get("rawsubkeys") === "1") {
    const rawSub = {};
    Object.keys(ev.markets || {}).sort().forEach(function (mk) {
      const m = ev.markets[mk] || {};
      rawSub[mk] = Object.keys(m.submarkets || {}).sort().map(function (sk) {
        const sels = (m.submarkets[sk] && m.submarkets[sk].selections) || [];
        return { sub: sk, firstSelectionParams: sels[0] && sels[0].params || null, n: sels.length };
      });
    });
    body.rawSubmarketKeys = rawSub;
  }
  if (url.searchParams.get("rawoutcomes") === "1") {
    const rawOut = {};
    Object.keys(ev.markets || {}).sort().forEach(function (mk) {
      const m = ev.markets[mk] || {};
      rawOut[mk] = {};
      Object.keys(m.submarkets || {}).sort().forEach(function (sk) {
        const sels = (m.submarkets[sk] && m.submarkets[sk].selections) || [];
        const keys = [];
        const paramKeys = new Set();
        sels.forEach(function (s) {
          if (keys.indexOf(s && s.outcome) < 0) keys.push(s && s.outcome);
          Object.keys((s && s.params) || {}).forEach(function (pk) { paramKeys.add(pk); });
        });
        rawOut[mk][sk] = { outcomes: keys, paramKeys: [...paramKeys] };
      });
    });
    body.rawOutcomeKeys = rawOut;
  }
  return bbSportyJson(body, 200, sbCacheHeaders(out.cached ? (out.stale ? "stale" : "hit") : "miss", out.cached ? out.ageMs : 0, { "X-Sporty-Upstream": "cloudbet", "X-Sporty-Store": out.cached ? (out.stale ? "stale-hit" : "read-hit") : "miss" }));
}
/* END LOCKED INPUT */
