/* PART of index.html. Inside , piece 1 of 7. */
  function marketName(p) {
    var n = String(p.name || ""), i = n.indexOf("<span"); if (i >= 0) n = n.slice(0, i);
    return n.replace(/<[^>]*>/g, "").trim() || String(p.marketKey || "").toUpperCase();
  }
   
  function pickText(p, meta) {
    var raw = p.bufferedPickText || p.displayPick || p.pick;
    try { if (typeof formatMarginPickForDisplay === "function") raw = formatMarginPickForDisplay(raw, p.marketKey, (meta && meta.homeTeam) || "Home", (meta && meta.awayTeam) || "Away", p.line); } catch (e) {}
    return String(raw || "").trim();
  }
   
   
  function candFromPick(p, s, meta) {
    var ln = usedLine(p);
     
    return {
      market: marketName(p), marketKey: String(p.marketKey || ""), pick: pickText(p, meta),
      line: isFinite(ln) && (String(p.marketKey || "").toLowerCase() === "handicap" || ln > 0) ? ln : null,
      grade: ihNormalizeGradeLabel(p.confidenceDisplay && p.confidenceDisplay !== "NaN" ? p.confidenceDisplay : (p.confidence || "")),
      win: s, paid: (function () { var q = p.priceReceipt && Number(p.priceReceipt.quoteAt); return q > 0 && Date.now() - q > 90 * 60e3 ? undefined : PriceRule.price(p.paid) || undefined; })(), /* Batch 1: saved price older than 90 min does not count */ pPush: fin(p.pushProbability) ? Number(p.pushProbability) : 0, edge: fin(p.edge) ? Number(p.edge) : null, lock: !!p.isLock, reach: engineRule.hard() ? p.reach || null : undefined, dq: DataQuality.pack(p),
      lineNote: String(p.lineNote || ""), lineNoteLong: String(p.lineNoteLong || ""),
      side: (function () { var mk = String(p.marketKey || "").toLowerCase(); return (mk === "handicap" || mk === "winner") && typeof ihPickSide === "function" ? ihPickSide(p) : ""; })(),  
      projection: fin(p.proj) ? Number(p.proj) : (fin(p.projection) ? Number(p.projection) : (fin(p.projectedTotal) ? Number(p.projectedTotal) : null)),
      reason: String(p.noPlayReason || p.whyPick || p.note || ""),
      h2hStatus: (function () { try { var _st = p && (p.meetingsForm || p.lastFive), _hh = _st && _st.h2h; var _s = String((_st && _st.rule === "MEETINGS_AND_FORM" && _st.status) || (_hh && _hh.status) || (_st && _st.status) || "").toUpperCase(); return (_s === "PASS" || _s === "FAIL" || _s === "UNAVAILABLE") ? _s : ""; } catch (_h2hStatusErr) { return ""; } })(),
      book: p.sportyBook && p.sportyBook.eventId && p.sportyBook.marketId && p.sportyBook.outcomeId ? { eventId: p.sportyBook.eventId, marketId: p.sportyBook.marketId, specifier: p.sportyBook.specifier, outcomeId: p.sportyBook.outcomeId } : null  
    };
  }
   
   
  /* Design: one place reads a game's current lines for Auto Parlay: the fixture list in memory, no request per game.
     bookId is the SportyBet event id, which is the Sportradar match id this page already uses for every match. */
  var _linesMemo = { list: null, map: {} };
  function linesOfGame(g) {
    var list = typeof _ihSpListCache !== "undefined" ? _ihSpListCache : null; if (!g || !list || !Array.isArray(list.events) || Date.now() - Number(list.at) > IH_SP_LIST_KEEP_MS) return null;
    if (_linesMemo.list !== list) _linesMemo = { list: list, map: {} };
    if (g.key in _linesMemo.map) return _linesMemo.map[g.key];
    var out = null;
    try {
      var hit = ihListedEvent(list.events, { engA: g.home, engB: g.away, srId: g.value, startMs: startMs(g) || null, league: g.league }), ev = hit && hit.event;
      if (ev && Array.isArray(ev.markets) && ev.markets.length) {
        var d = ihSportyPageEvent({ data: ev, provider: ev.provider }, ev, Number(ev.__at) || list.at).data, swapped = ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, g.home, g.away, false);
        var parsed = ihBookmakerParseEvent(d); if (swapped) ihBookmakerSwapParsedTeamFields(parsed);
        var lines = ihLineEntry({ data: d, swapped: swapped }, parsed);
        if (Object.keys(lines).length) out = { lines: lines, markets: d.markets || [], eventId: ihALNormCbEventId(ev.eventId), sbId: String(ev.sbEventId || (/sportybet/.test(String(ev.provider || "")) ? ev.eventId : "") || "").replace(/^sr:match:/, ""), at: Number(ev.__at) || list.at };
      }
    } catch (_e) { out = null; }
    _linesMemo.map[g.key] = out; return out;
  }
