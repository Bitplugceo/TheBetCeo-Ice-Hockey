/* PART of index.html. Inside ihEdgeLabModule, piece 2 of 3. */
  function sideDir(p) { var s = typeof ihPickSide === "function" ? ihPickSide(p) : ""; if (s) return s; var t = lc(p && p.side); return t === "home" || t === "team_a" ? "home" : t === "away" || t === "team_b" ? "away" : ""; }
  function parseLines(data, league) {
    var out = {}, ctx = {}, markets = data && data.markets || [], home = data && data.homeTeamName, away = data && data.awayTeamName;
    IH_SPORTY_BET_FIELDS.forEach(function (f) {
      if (typeof ihBookmakerFieldAllowedForLeague === "function" && !ihBookmakerFieldAllowedForLeague(f[1], league)) return;
      var r = null; try { r = ihBookmakerResolveField(markets, f, home, away, NaN, ctx); } catch (e) { r = null; }
      if (r) { out[f[0]] = r; if (f[2] === "FT total") ctx.ft = Number(r.line); if (f[2] === "P1 total") ctx.h1 = Number(r.line); }
    });
    return out;
  }
  /* line watch reads the match list already in memory; no request of its own per game */
  async function loadEvent(p, ko) {
    var list = await ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false);
    var hit = ihListedEvent(list && list.events, { srId: p.eventId, engA: p.homeTeam, engB: p.awayTeam, startMs: ko, league: p.league }), ev = hit && hit.event;
    if (!ev || !Array.isArray(ev.markets) || !ev.markets.length || !(Date.now() - (Number(ev.__at) || 0) < 15 * 60000)) return null;
    var d = ihSportyPageEvent({ data: ev, provider: ev.provider }, ev, Number(ev.__at)).data;
    return d ? { data: d, swapped: ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, p.homeTeam, p.awayTeam, false) } : null;
  }
  var tab = "rec";
  var extraTabs = [];
