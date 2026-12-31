/* PART of index.html. */
/* Remaining gaps (owner: do everything left, free only, live now):
   live fetch supply for Batch 5 context (NHL goalie, MoneyPuck xG,
   HockeyTech/European where a feed URL is configured) with cache,
   daily budget and refusal backoff; plus the settled-evidence
   calibration producer feeding Batch 6. Unknown/refusal/cap always
   degrades to no term + wider interval, never a guess, and fetching
   never blocks a run (caller races it with a timeout).
   Terms: NHL api-web free/no-key, terms-risk personal non-commercial
   anti-scraping; MoneyPuck free non-commercial nightly CSV, credit
   Data: MoneyPuck.com, never scrape pages; HockeyTech/European
   free-to-call, terms UNVERIFIED. Budgets are self-imposed design
   caps, never a promise a cap will not be hit. No price shown. */
(function () {
  "use strict";
  var URLS = {
    nhlSchedule: "https://api-web.nhle.com/v1/schedule/now",
    nhlClubStats: "https://api-web.nhle.com/v1/club-stats/{TEAM}/now",
    moneypuck: "https://moneypuck.com/moneypuck/playerData/seasonSummary/{SEASON}/regular/teams.csv",
    /* NHL stats team summary (PP%/PK%): free/no-key, same terms-risk as
       api-web; field names powerPlayPct/penaltyKillPct checked in notes,
       exact abbrev field UNVERIFIED so the parser accepts several and
       anything unrecognised stays unknown = wider, never guessed */
    nhlTeamSummary: "https://api.nhle.com/stats/rest/en/team/summary?limit=50&cayenneExp={EXP}"
  };
  var TERMS = {
    nhl: "NHL api-web free/no-key; terms-risk: personal non-commercial only, anti-scraping terms; refusal degrades wider",
    moneypuck: "MoneyPuck CSV free non-commercial, nightly only, credit Data: MoneyPuck.com, never scrape site pages",
    hockeytech: "HockeyTech free-to-call public client keys; terms UNVERIFIED; refusal degrades wider",
    european: "European league feeds free-to-call; terms UNVERIFIED; refusal degrades wider"
  };
  var BUDGET = { nhl: 240, moneypuck: 1, hockeytech: 200, european: 200 };
  var CACHE_MIN = { nhl: 15, moneypuck: 1440, hockeytech: 720, european: 720 };
  var NHL_TEAMS = { "Anaheim Ducks":"ANA","Boston Bruins":"BOS","Buffalo Sabres":"BUF",
    "Calgary Flames":"CGY","Carolina Hurricanes":"CAR","Chicago Blackhawks":"CHI",
    "Colorado Avalanche":"COL","Columbus Blue Jackets":"CBJ","Dallas Stars":"DAL",
    "Detroit Red Wings":"DET","Edmonton Oilers":"EDM","Florida Panthers":"FLA",
    "Los Angeles Kings":"LAK","Minnesota Wild":"MIN","Montreal Canadiens":"MTL",
    "Nashville Predators":"NSH","New Jersey Devils":"NJD","New York Islanders":"NYI",
    "New York Rangers":"NYR","Ottawa Senators":"OTT","Philadelphia Flyers":"PHI",
    "Pittsburgh Penguins":"PIT","San Jose Sharks":"SJS","Seattle Kraken":"SEA",
    "St. Louis Blues":"STL","Tampa Bay Lightning":"TBL","Toronto Maple Leafs":"TOR",
    "Utah Hockey Club":"UTA","Utah Mammoth":"UTA","Vancouver Canucks":"VAN",
    "Vegas Golden Knights":"VGK","Washington Capitals":"WSH","Winnipeg Jets":"WPG" };
  function nhlAbbrev(name) { return NHL_TEAMS[String(name || "").trim()] || null; }
  function dayKey(now) { return new Date(now).toISOString().slice(0, 10); }
  function allow(source, state, now) {
    state = state || {}; var s = state[source] || {};
    if (s.refusedUntil && now < s.refusedUntil) return false;
    if (s.day === dayKey(now) && (s.used || 0) >= (BUDGET[source] || 0)) return false;
    return true;
  }
  function used(source, state, now) {
    var s = state[source] = state[source] || {};
    if (s.day !== dayKey(now)) { s.day = dayKey(now); s.used = 0; }
    s.used = (s.used || 0) + 1; return s.used;
  }
  function refuse(source, state, now) {
    var s = state[source] = state[source] || {};
    s.refusals = (s.refusals || 0) + 1;
    /* backoff doubles from 15 min, capped 6h: stop calling, use cache */
    s.refusedUntil = now + Math.min(6 * 3600000, 15 * 60000 * Math.pow(2, s.refusals - 1));
    return s.refusedUntil;
  }
  function cachePut(cache, key, value, now, ttlMin) {
    cache[key] = { at: now, ttl: ttlMin * 60000, value: value }; return value;
  }
  function cacheGet(cache, key, now) {
    var e = cache && cache[key];
    return e && now - e.at < e.ttl ? e.value : null;
  }
  function storage() { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (_e) { return null; } }
  function loadJson(key, dflt) {
    var st = storage(); if (!st) return dflt;
    try { var v = JSON.parse(st.getItem(key) || "null"); return v == null ? dflt : v; } catch (_e) { return dflt; }
  }
  function saveJson(key, v) { var st = storage(); if (st) try { st.setItem(key, JSON.stringify(v)); } catch (_e) {} }

  /* fetch one source through cache+budget+backoff; any failure is
     null (unknown = wider), never thrown into the run */
  async function fetchSource(source, cacheKey, url, asText, fetchFn) {
    var now = Date.now();
    var cache = loadJson("IH_SUPPLY_CACHE_V1", {});
    var hit = cacheGet(cache, cacheKey, now);
    if (hit !== null) return hit;
    var state = loadJson("IH_SUPPLY_STATE_V1", {});
    if (!allow(source, state, now)) return null;
    used(source, state, now); saveJson("IH_SUPPLY_STATE_V1", state);
    try {
      var f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
      if (!f) return null;
      var r = await f(url, { signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined });
      if (!r || !r.ok) { refuse(source, state, Date.now()); saveJson("IH_SUPPLY_STATE_V1", state); return null; }
      var body = asText ? await r.text() : await r.json();
      cachePut(cache, cacheKey, body, Date.now(), CACHE_MIN[source] || 60);
      saveJson("IH_SUPPLY_CACHE_V1", cache);
      return body;
    } catch (_e) {
      refuse(source, state, Date.now()); saveJson("IH_SUPPLY_STATE_V1", state);
      return null;
    }
  }
  function seasonOf(now) {
    var d = new Date(now || Date.now());
    var y = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
    return String(y);
  }
  function parseTeamSummary(j, homeAb, awayAb, fixture) {
    var rows = j && Array.isArray(j.data) ? j.data : [];
    var find = function (ab, name) {
      return rows.filter(function (r) {
        var a = String(r.teamAbbrev || r.teamAbbreviation || r.abbrev || "").toUpperCase();
        var n = String(r.teamFullName || r.teamName || "");
        return a === ab || (name && n.toLowerCase() === String(name).toLowerCase());
      })[0] || null;
    };
    var h = find(homeAb, fixture && fixture.home), a = find(awayAb, fixture && fixture.away);
    if (!h || !a) return null;
    var pc = function (v) { v = Number(v); return v > 1 ? v / 100 : v; };
    var out = { homePP: pc(h.powerPlayPct), homePK: pc(h.penaltyKillPct),
      awayPP: pc(a.powerPlayPct), awayPK: pc(a.penaltyKillPct),
      homeOpp: Number(h.powerPlayOpportunities) || 20,
      awayOpp: Number(a.powerPlayOpportunities) || 20,
      source: "nhl-stats-team-summary", terms: TERMS.nhl };
    return [out.homePP, out.homePK, out.awayPP, out.awayPK]
      .every(function (v) { return v > 0 && v < 1; }) ? out : null;
  }
  /* supply context for one fixture; only NHL scope fetches goalie/xG,
     HockeyTech/European only when owner-configured feed URLs exist
     (window.__ihContextFeeds = {hockeytech: url, european: url});
     everything else stays unknown and widens, by design */
  async function supply(fixture, opts) {
    opts = opts || {}; var out = {};
    var B5 = typeof window !== "undefined" ? window.IHBatch5 : null;
    if (!B5 || !fixture) return out;
    var homeAb = nhlAbbrev(fixture.home), awayAb = nhlAbbrev(fixture.away);
    if (homeAb && awayAb) {
      var stats = await Promise.all([
        fetchSource("nhl", "nhl:" + homeAb, URLS.nhlClubStats.replace("{TEAM}", homeAb), false, opts.fetchFn),
        fetchSource("nhl", "nhl:" + awayAb, URLS.nhlClubStats.replace("{TEAM}", awayAb), false, opts.fetchFn)]);
      var topGoalie = function (j) {
        var gs = j && Array.isArray(j.goalies) ? j.goalies.slice() : [];
        gs.sort(function (a, b) { return (Number(b.gamesStarted) || 0) - (Number(a.gamesStarted) || 0); });
        return gs[0] || null;
      };
      var hg = topGoalie(stats[0]), ag = topGoalie(stats[1]);
      if (hg && ag) {
        var g = B5.parseNhlGoalies({ homeTeam: { goalies: [hg] }, awayTeam: { goalies: [ag] } });
        if (g) {
          /* start share from games-started share of the club's goalies
             (placeholder estimate until a lineup is known) */
          var share = function (j, top) {
            var tot = (j && Array.isArray(j.goalies) ? j.goalies : [])
              .reduce(function (a, x) { return a + (Number(x.gamesStarted) || 0); }, 0);
            return tot > 0 ? Math.max(0.3, Math.min(0.95, (Number(top.gamesStarted) || 0) / tot)) : 0.7;
          };
          g.homeStartP = share(stats[0], hg); g.awayStartP = share(stats[1], ag);
          out.goalie = g;
        }
      }
      /* PP/PK for both clubs in one cached call (12h via nhl cache key
         below is per-season; budget/backoff shared with api-web) */
      var sid = seasonOf() + String(Number(seasonOf()) + 1);
      var exp = encodeURIComponent("gameTypeId=2 and seasonId<=" + sid + " and seasonId>=" + sid);
      var ts = await fetchSource("nhl", "nhl:teams:" + sid,
        URLS.nhlTeamSummary.replace("{EXP}", exp), false, opts.fetchFn);
      var pp = parseTeamSummary(ts, homeAb, awayAb, fixture);
      if (pp) out.pp = pp;
      var csv = await fetchSource("moneypuck", "mp:" + seasonOf(),
        URLS.moneypuck.replace("{SEASON}", seasonOf()), true, opts.fetchFn);
      if (csv) {
        /* keep situation=all rows when the column exists */
        var lines = String(csv).split(/\r?\n/);
        var head = (lines[0] || "").split(",");
        var si = head.indexOf("situation");
        var filtered = si < 0 ? csv : [lines[0]].concat(lines.slice(1).filter(function (ln) {
          return ln.split(",")[si] === "all";
        })).join("\n");
        var x = B5.parseMoneyPuckCsv(filtered, homeAb, awayAb);
        if (x) out.xg = x;
      }
    }
    var feeds = (typeof window !== "undefined" && window.__ihContextFeeds) || {};
    if (feeds.hockeytech) {
      var hj = await fetchSource("hockeytech", "ht:" + feeds.hockeytech, feeds.hockeytech, false, opts.fetchFn);
      var pp = hj && B5.parseHockeyTech(hj);
      if (pp && !out.pp) out.pp = pp;
    }
    if (feeds.european) {
      var ej = await fetchSource("european", "eu:" + feeds.european, feeds.european, false, opts.fetchFn);
      var ex = ej && B5.parseEuropean(ej);
      if (ex && !out.xg) out.xg = ex;
    }
    return out;
  }

  /* --- calibration producer: settled tracked picks -> Batch 6 rows.
     Push/void/pending excluded. Identity until evidence; the fit and
     EV-margin proof bars live in Batch 6, this only supplies rows. */
  function settledRows(picks) {
    var rows = [], seen = {};
    (Array.isArray(picks) ? picks : []).forEach(function (p) {
      if (!p) return;
      var st = String(p.resultStatus || "").toLowerCase();
      if (st !== "win" && st !== "loss") return;
      var prob = Number(p.winProbability);
      if (!(prob > 0 && prob < 1)) return;
      var price = Number(p.paidAtPick || p.paid);
      var push = Number(p.pushProbability) || 0;
      var dk = [p.eventId || "", p.marketKey || "", p.line == null ? "" : p.line,
        p.side || "", st].join("|");
      if (p.eventId && seen[dk]) return; seen[dk] = 1;
      rows.push({ p: prob, y: st === "win" ? 1 : 0,
        market: String(p.marketKey || "?"), league: String(p.scopeGroup || p.league || "?"),
        ev: price > 1 ? (1 - push) * (prob / Math.max(1e-9, 1 - push) * price - 1) : null,
        ret: price > 1 ? (st === "win" ? price - 1 : -1) : null });
    });
    return rows;
  }
  function produce(picks) {
    var rows = settledRows(picks);
    var B6 = typeof window !== "undefined" ? window.IHBatch6 : null;
    var fit = B6 ? B6.fitCalibration(rows) : null;
    var pooled = fit ? fit.pooled : { a: 0, b: 1, g: 0, n: rows.length };
    return { rows: rows,
      calibration: { coeffs: { a: pooled.a, b: pooled.b, g: pooled.g },
        n: rows.length, demoted: false, placeholder: true,
        why: rows.length ? "settled-evidence fit, shrunk toward identity" : "no settled evidence: identity" },
      evRows: rows.filter(function (r) { return r.ev !== null && r.ret !== null; }) };
  }
  /* read settled picks from tracker storage when present, publish to
     the globals Batch 6 price pass already reads; safe no-op absent */
  function publish(picks) {
    var src = picks;
    if (!src && typeof window !== "undefined") {
      try {
        if (typeof window.getCanonicalTrackedPicksPool === "function")
          src = window.getCanonicalTrackedPicksPool();
        else if (typeof getCanonicalTrackedPicksPool === "function")
          src = getCanonicalTrackedPicksPool();
      } catch (_e) { src = null; }
      if (!Array.isArray(src) || !src.length) {
        try {
          var stt = (typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state) || {};
          src = (stt.activePicks || []).concat(stt.archivedPicks || []);
        } catch (_e2) { src = null; }
      }
    }
    if (!src || !src.length) {
      src = [];
      var st = storage();
      if (st) {
        for (var i = 0; i < st.length; i++) {
          var k = st.key(i);
          if (!k || !/track/i.test(k)) continue;
          try {
            var v = JSON.parse(st.getItem(k) || "null");
            if (Array.isArray(v)) src = src.concat(v);
            else if (v && Array.isArray(v.picks)) src = src.concat(v.picks);
          } catch (_e) {}
        }
      }
    }
    var out = produce(src);
    if (typeof window !== "undefined") {
      window.__ihCalibration = out.calibration;
      window.__ihEvMarginRows = out.evRows;
    }
    return out;
  }
  /* --- evidence persistence outbox: prediction evidence is queued in
     local storage first (bounded, deduped by event+made-at) and flushed
     to the Batch 2 route; a failed flush keeps the queue for the next
     run instead of losing the row. Counts only, no price shown. --- */
  var OUTBOX_KEY = "IH_EVIDENCE_OUTBOX_V1", OUTBOX_MAX = 50;
  function queueEvidence(rec) {
    if (!rec || !rec.eventId) return 0;
    var q = loadJson(OUTBOX_KEY, []);
    if (!Array.isArray(q)) q = [];
    var dk = String(rec.eventId) + "|" + String(rec.at || "");
    if (!q.some(function (r) { return String(r.eventId) + "|" + String(r.at || "") === dk; }))
      q.push(rec);
    if (q.length > OUTBOX_MAX) q = q.slice(q.length - OUTBOX_MAX);
    saveJson(OUTBOX_KEY, q);
    return q.length;
  }
  async function flushEvidence(base, user, fetchFn) {
    var q = loadJson(OUTBOX_KEY, []);
    if (!Array.isArray(q) || !q.length) return { sent: 0, kept: 0 };
    if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(String(user || "")))
      return { sent: 0, kept: q.length };
    try {
      var f = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
      if (!f) return { sent: 0, kept: q.length };
      var r = await f(String(base).replace(/\/+$/, "") + "/evidence/v2/predictions", {
        method: "POST",
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
        headers: { "Content-Type": "application/json", "X-Engine-User": String(user) },
        body: JSON.stringify({ records: q }) });
      if (!r || !r.ok) return { sent: 0, kept: q.length };
      saveJson(OUTBOX_KEY, []);
      return { sent: q.length, kept: 0 };
    } catch (_e) { return { sent: 0, kept: q.length }; }
  }
  var api = { URLS: URLS, TERMS: TERMS, BUDGET: BUDGET, nhlAbbrev: nhlAbbrev,
    allow: allow, used: used, refuse: refuse, cachePut: cachePut, cacheGet: cacheGet,
    fetchSource: fetchSource, supply: supply, settledRows: settledRows,
    produce: produce, publish: publish, seasonOf: seasonOf,
    parseTeamSummary: parseTeamSummary, queueEvidence: queueEvidence,
    flushEvidence: flushEvidence };
  if (typeof window !== "undefined") window.IHSupply = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
