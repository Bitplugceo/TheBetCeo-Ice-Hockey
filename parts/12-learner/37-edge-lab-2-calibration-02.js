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
  /* Design: closing lines come from the match list already in memory; no request of their own is made per game */
  async function loadEvent(p, ko) {
    var list = await ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false);
    var hit = ihListedEvent(list && list.events, { srId: p.eventId, engA: p.homeTeam, engB: p.awayTeam, startMs: ko, league: p.league }), ev = hit && hit.event;
    if (!ev || !Array.isArray(ev.markets) || !ev.markets.length || !(Date.now() - (Number(ev.__at) || 0) < 15 * 60000)) return null;
    var d = ihSportyPageEvent({ data: ev, provider: ev.provider }, ev, Number(ev.__at)).data;
    return d ? { data: d, swapped: ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, p.homeTeam, p.awayTeam, false) } : null;
  }
  var capAsked = new Map(), capBusy = false, capLast = { at: 0, captured: 0, tried: 0, waiting: 0, note: "" };
  async function captureClosing() {
    if (capBusy || document.hidden || navigator.onLine === false) return capLast;
    if (typeof AppState === "undefined" || !AppState.tracker || !AppState.tracker.state) return capLast;
    capBusy = true;
    var captured = 0, tried = 0, waiting = 0;
    try {
      var now = Date.now(), groups = new Map();
      (AppState.tracker.state.activePicks || []).forEach(function (p) {
        if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
        var mk = lc(p.marketKey);
        if (mk === "handicap" ? !sideDir(p) : (!CLV_FIELD[mk] || !pickSide(p))) return;
        if (num(p.closingLine) != null && !p.closingAt) return;
        var ko = typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
        if (!ko) return;
        var mins = (ko - now) / 60000; if (mins <= 0.5) return;
        if (mins > CLV_WINDOW_MIN) { waiting++; return; }
        if (now - (Number(p.closingAt) || 0) < CLV_MIN_GAP_MS) return;
        var gk = String(p.sportyEventId || p.eventId || (p.homeTeam + "|" + p.awayTeam)) + "|" + ko;
        if (!groups.has(gk)) groups.set(gk, { key: gk, ko: ko, picks: [] });
        groups.get(gk).picks.push(p);
      });
      /* the games asked longest ago first, so that none stands in the way of the others */
      var list = Array.from(groups.values()).sort(function (a, b) { return (capAsked.get(a.key) || 0) - (capAsked.get(b.key) || 0) || a.ko - b.ko; }).slice(0, CLV_MAX_EVENTS);
      capAsked.forEach(function (_at, k) { if (!groups.has(k) && now - _at > 6 * 36e5) capAsked.delete(k); });
      for (var gi = 0; gi < list.length; gi++) {
        var g = list[gi], first = g.picks[0]; tried++; capAsked.set(g.key, Date.now());
        var ev = null; try { ev = await loadEvent(first, g.ko); } catch (e) { ev = null; }
        if (!ev) continue;
        var parsed = parseLines(ev.data, first.league), stamp = Date.now();
        g.picks.forEach(function (p) {
          var mk2 = lc(p.marketKey), lp = num(ihPublishedLine(p));
var closeLine = null, side = "", refLine = num(p.midLine) != null ? num(p.midLine) : lp; /* Design: a pick that got the half goal of a whole-number line is compared on the main line it was decided on */
          if (refLine == null) return;
          if (mk2 === "handicap") {
            side = sideDir(p); if (!side) return;
            var main = ihBookmakerResolveHandicapLine(ev.data.markets, ev.data.homeTeamName, ev.data.awayTeamName, NaN);
            if (!main || main.suspended === true) return;
            closeLine = ev.swapped ? -Number(main.line) : Number(main.line);
          } else {
            var fid = CLV_FIELD[mk2]; if (ev.swapped && CLV_SWAP[fid]) fid = CLV_SWAP[fid];
            var r = parsed[fid]; if (!r || num(r.line) == null) return;
            side = pickSide(p); closeLine = Number(r.line);
          }
          p.closingLine = closeLine; p.clvRefLine = refLine;
          p.clv = typeof computeClv === "function" ? computeClv(side, refLine, closeLine) : null;
          p.closingAt = stamp; p.closingMinsToTip = Math.max(0, Math.round((g.ko - stamp) / 60000)); p.closingSource = "auto";
          captured++;
        });
      }
      if (captured && typeof scheduleTrackerSave === "function") scheduleTrackerSave();
    } catch (e) { capLast.note = String(e && e.message || e).slice(0, 120); }
    finally { capBusy = false; }
    capLast = { at: Date.now(), captured: captured, tried: tried, waiting: waiting, note: capLast.note };
    return capLast;
  }
  function clvData() {
    var pool = []; try { pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : []; } catch (e) { pool = []; }
    var settled = pool.filter(function (p) { return p && /^(win|loss|push)$/i.test(String(p.resultStatus || "")); });
    var withClv = pool.filter(function (p) { return p && num(p.closingLine) != null && num(p.clv) != null; });
    var fresh = withClv.filter(function (p) { var m = num(p.closingMinsToTip);
return m != null && m >= 0 && m <= CLV_FRESH_MIN; });
    function split(arr) {
      var pos = arr.filter(function (p) { return p.clv > 0; }), neg = arr.filter(function (p) { return p.clv < 0; }), zero = arr.filter(function (p) { return num(p.clv) === 0; });
      function rec(a) { var s = a.filter(function (p) { return /^(win|loss)$/i.test(String(p.resultStatus || "")); }), w = s.filter(function (p) { return /^win$/i.test(p.resultStatus); }).length; return { n: s.length, w: w, wr: s.length ? w / s.length : null }; }
      var sum = arr.reduce(function (a, p) {
return a + (num(p.clv) || 0);
 }, 0);
      return { n: arr.length, pos: pos.length, neg: neg.length, zero: zero.length, avg: arr.length ? sum / arr.length : null, beat: arr.length ? pos.length / arr.length : null, posRec: rec(pos), negRec: rec(neg) };
    }
    var byMarket = {};
    fresh.forEach(function (p) { var k = lc(p.marketKey); (byMarket[k] = byMarket[k] || []).push(p); });
    var markets = Object.keys(byMarket).map(function (k) { var s = split(byMarket[k]); s.market = k; return s; }).sort(function (a, b) { return b.n - a.n; });
    var pend = (AppState.tracker.state.activePicks || []).filter(function (p) {
      if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return false;
      var mk = lc(p.marketKey);
      return (mk === "handicap" || !!CLV_FIELD[mk]) && num(p.closingLine) == null;
    }).length;
    return { settled: settled.length, captured: withClv.length, fresh: fresh.length, all: split(fresh), markets: markets, awaiting: pend };
  }
  var tab = "clv";
  var extraTabs = [];
