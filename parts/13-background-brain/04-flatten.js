/* PART of index.html. Inside , piece 2 of 4. */


  function eventKeyOf(b) {
    var lg = lower(b && b.league) || "unknown";
    var id = b && (b.eventIdVerified && b.eventId ? b.eventId : b.eventKey || b.eventId || b.id);
    if (id != null && String(id).trim() !== "") return lg + "|" + String(id);
    var a = normName(b && b.teamAName), c = normName(b && b.teamBName), t = num(b && b.eventDateMs);
    return a && c && isMs(t) && t < 8e15 ? lg + "|" + a + "~" + c + "|" + new Date(t).toISOString().slice(0, 10) : "";
  }
  function competitionOf(b) {
    var c = b && (b.competitionId != null ? b.competitionId : b.fixtureMeta && (b.fixtureMeta.competitionId || b.fixtureMeta.tournamentId));
    return c == null || c === "" ? null : String(c);
  }
  function resultOf(m) {
    var r = String(m && m.result || "").toUpperCase();
    return r === "WIN" || r === "LOSS" || r === "PUSH" ? r : null;
  }
  function sideOf(m) {
    var s = String(m && (m.side || "") || "").toUpperCase();
    if (s === "OVER" || s === "UNDER" || s === "A" || s === "B" || s === "HOME" || s === "AWAY") return s;
    var p = String(m && (m.originalPick || m.pick) || "").toUpperCase();
    if (/\bOVER\b/.test(p)) return "OVER";
    if (/\bUNDER\b/.test(p)) return "UNDER";
    return s || null;
  }
  /* two lists of the same games; a list that is not there at all takes nothing from the other */
  function pairClean(x, y) {
    if (!Array.isArray(x) || !Array.isArray(y) || !x.length || !y.length) return [finiteList(x), finiteList(y)];
    var a = [], b = [];
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var u = num(x[i]), w = num(y[i]); if (u !== null && w !== null) { a.push(u); b.push(w); } }
    return [a, b];
  }
  function seriesOf(b, mk) {
    var s = b && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk];
    if (!s || typeof s !== "object") return null;
    var a = pairClean(s.aS, s.aA), b2 = pairClean(s.bS, s.bA), h = pairClean(s.aH, s.bH);
    return { aS: a[0], aA: a[1], bS: b2[0], bA: b2[1], aH: h[0], bH: h[1] };
  }
  function seriesDepth(s) {
    if (!s) return 0;
    return Math.min(s.aS.length, s.aA.length, s.bS.length, s.bA.length);
  }

  function classifyRecord(b, m) {
    var reasons = [], hard = [], partial = [];
    var mk = lower(m && m.marketKey);
    var cap = num(b && b.capturedAtMs), ev = num(b && b.eventDateMs);
    if (!isMs(ev) && !(b && b.eventId)) return { status: STATUS.UNREPAIRABLE, reasons: ["no_event_date_and_no_event_id"] };
    if (!isMs(cap)) hard.push("capture_time_missing");
    if (isMs(cap) && isMs(ev) && cap >= ev) hard.push("captured_at_or_after_start");
    if (b && b.homeAwayReversedWarning) hard.push("home_away_reversed_warning");
    if (b && normName(b.teamAName) && normName(b.teamAName) === normName(b.teamBName)) hard.push("team_a_equals_team_b");
    if (!mk || mk === "unknown") hard.push("market_unknown");
    var res = resultOf(m), act = num(m && m.actualValue), line = num(m && m.line), side = sideOf(m);
    if (res && act === null) hard.push("result_without_actual_value");
    if (res && act !== null && line !== null && (side === "OVER" || side === "UNDER") && String(m.decision || "").toUpperCase() !== "NO PLAY") {
      var expect = act === line ? "PUSH" : ((side === "OVER") === (act > line) ? "WIN" : "LOSS");
      if (expect !== res) hard.push("grading_mismatch");
    }
    if (!isMs(ev)) partial.push("event_date_missing");
    if (!(b && b.eventIdentityVerified === true)) partial.push("event_identity_unverified");
    if (!competitionOf(b)) partial.push("competition_id_missing");
    if (res && act !== null && side !== "OVER" && side !== "UNDER" && mk !== "w_ou" && String(m.decision || "").toUpperCase() !== "NO PLAY") { var ownSide = side === "TEAM_A" || side === "TEAM_B", d = mk === "handicap" ? (line === null ? null : act + line) : mk === "winner" ? act : null, fits = !ownSide || d === null ? null : Math.abs(d) < 1e-9 ? "PUSH" : (side === "TEAM_A") === (d > 0) ? "WIN" : "LOSS"; if (fits && fits !== res) hard.push("grading_mismatch"); }
    if (line === null && mk !== "winner") partial.push("no_market_line");
    var s = seriesOf(b, mk), depth = seriesDepth(s);
    if (!s) partial.push("no_captured_input_series");
    else if (depth < WINDOW) partial.push(depth >= 5 ? "series_last5_only" : "series_short");
    if (hard.length) return { status: STATUS.QUARANTINED, reasons: hard.concat(partial) };
    reasons = partial;
    return { status: reasons.length ? STATUS.PARTIAL : STATUS.VERIFIED, reasons: reasons, seriesDepth: depth };
  }

  function flatten(batches, opts) {
    opts = opts || {};
    var latest = {}, unnamed = 0, settled = {};
    (Array.isArray(batches) ? batches : []).forEach(function (b) {
      if (!b || !Array.isArray(b.markets)) return;
      var ek = eventKeyOf(b); if (!ek) { unnamed++; return; }
      b.markets.forEach(function (m) {
        if (!m) return;
        var mk = lower(m.marketKey);
        var key = ek + "|" + mk;
        var cap = num(b.capturedAtMs) || 0, ev = num(b.eventDateMs);
        var pre = isMs(ev) && cap > 0 && cap < ev ? 1 : 0;
        var ser = b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk] ? (b.omegaCtx.venue ? 2 : 1) : 0;
        var done = m.result && m.actualValue != null ? 1 : 0; /* of two equal copies the one with the result counts */
        var cur = latest[key];
        if (done && (!settled[key] || cap > settled[key].cap)) settled[key] = { m: m, cap: cap };
        if (!cur || pre > cur.pre || (pre === cur.pre && (ser > cur.ser || (ser === cur.ser && (cap > cur.cap || cap === cur.cap && done > cur.done))))) latest[key] = { b: b, m: m, cap: cap, pre: pre, ser: ser, done: done };
      });
    });
    var rows = [];
    Object.keys(latest).sort().forEach(function (key) {
      var b = latest[key].b, m = latest[key].m, mk = lower(m.marketKey), st = settled[key] && settled[key].m;
      if (st && st !== m && (!resultOf(m) || resultOf(m) === resultOf(st) && num(m.actualValue) === null) && sideOf(st) === sideOf(m) && num(st.line) === num(m.line)) m = Object.assign({}, m, { result: st.result, actualValue: st.actualValue, actualFrom: st.actualFrom || m.actualFrom });
      /* Design: Every ice hockey market is played by its chance. The distance above 50% is what the play minimum works on, so it stands where other sports have the points. */
      var byChance = m.thresholdKind === "probability", chance = num(m.winProbability != null ? m.winProbability : m.winProbabilityRaw) /* the corrected chance, the one live play is judged by */, base = num(m.baseThreshold != null ? m.baseThreshold : m.thresholdUsed);
      var q = classifyRecord(b, m);
      var series = seriesOf(b, mk);
      rows.push({
        key: key,
        eventKey: eventKeyOf(b),
        league: lower(b.league) || "unknown",
        competitionId: competitionOf(b),
        market: mk,
        teamA: normName(b.teamAName), teamB: normName(b.teamBName),
        teamAName: b.teamAName || null, teamBName: b.teamBName || null,
        eventMs: num(b.eventDateMs) || num(b.capturedAtMs) || 0,
        capturedAtMs: num(b.capturedAtMs),
        decision: String(m.decision || (/^(NO PLAY|NAN|—|–|-)$/i.test(String(m.pick || "").trim()) ? "NO PLAY" : "PLAY")).toUpperCase(),
        side: sideOf(m),
        reason: String(m.reason || ""),
        gateClass: m.gateClass || null,
        line: num(m.line),
        projection: num(m.projection),
        baseProjection: num(m.baseProjection != null ? m.baseProjection : m.projection),
        edge: byChance ? (chance === null ? null : chance / Math.max(1e-9, 1 - (num(m.pushProbability) || 0)) - 0.5) : num(m.edge),
        baseThreshold: byChance && base !== null ? base - 0.5 : base,
        own: !opts.formula || String(m.formula || "").split("/")[0] === opts.formula,
        winProbability: num(m.winProbability) || null,
        pushProbability: num(m.pushProbability) || null,
        confidence: String(m.confidence || "UNRATED").toUpperCase(),
        result: resultOf(m),
        actual: num(m.actualValue),
        settled: !!resultOf(m) && num(m.actualValue) !== null,
        observed: num(m.actualValue) !== null && (!!resultOf(m) || String(m.result || "").toUpperCase() === "OBSERVED"),
        forecastOnly: m.forecastOnly === true || (num(m.line) === null && String(m.decision || "").toUpperCase() === "NO PLAY"),
        leagueAllowed: m.leagueAllowed !== false,
        modelVersion: m.modelVersion || b.modelVersion || null,
        configFingerprint: m.configFingerprint || null,
        series: series,
        seriesDepth: seriesDepth(series),
        quality: q.status,
        qualityReasons: q.reasons,
        shadowVeto: m.features && m.features.ihBrShadowVeto ? String(m.features.ihBrShadowVeto) : null,
        shadowSlate: !!(b && b.shadowSlate === true),
        reconstructed: !!(b && b.reconstructed === true),
        venue: b && b.omegaCtx && b.omegaCtx.venue ? b.omegaCtx.venue : null
      });
    });
    if (unnamed) rows.unnamed = unnamed;
    return rows;
  }


  function tierOf(nVerifiedEvents) {
    if (nVerifiedEvents >= TIERS.promotion) return "PROMOTION_READY";
    if (nVerifiedEvents >= TIERS.validation) return "VALIDATION_READY";
    if (nVerifiedEvents >= TIERS.research) return "RESEARCH_READY";
    return "COLLECTING";
  }

  function coverageMatrix(rows) {
    var scopes = {};
    function bucket(key, league, comp, market) {
      return scopes[key] || (scopes[key] = {
        scope: key, league: league, competitionId: comp, market: market,
        rows: 0, events: {}, settledEvents: {}, verifiedSettledEvents: {},
        play: 0, noPlay: 0, wins: 0, losses: 0, pushes: 0,
        withLine: 0, l10Complete: 0, l5Only: 0,
        verified: 0, partial: 0, quarantined: 0, unrepairable: 0, disabledScopeRows: 0
      });
    }
    var reasonTotals = {};
    rows.forEach(function (r) {
      [["league", r.league + "|*|" + r.market, r.league, null]].concat(r.competitionId == null || r.competitionId === "" ? [] : [["comp", r.league + "|" + r.competitionId + "|" + r.market, r.league, r.competitionId]]).forEach(function (lv) {
        var s = bucket(lv[1], lv[2], lv[3], r.market);
        s.rows++;
        s.events[r.eventKey] = 1;
        if (r.decision === "NO PLAY") s.noPlay++; else s.play++;
        if (r.line !== null) s.withLine++;
        if (r.seriesDepth >= WINDOW) s.l10Complete++;
        else if (r.seriesDepth >= 5) s.l5Only++;
        if (!r.leagueAllowed) s.disabledScopeRows++;
        s[{ VERIFIED: "verified", PARTIAL: "partial", QUARANTINED: "quarantined", UNREPAIRABLE: "unrepairable" }[r.quality]]++;
        if (r.settled) {
          s.settledEvents[r.eventKey] = 1;
          if (r.quality === STATUS.VERIFIED) s.verifiedSettledEvents[r.eventKey] = 1;
          if (r.decision !== "NO PLAY") {
            if (r.result === "WIN") s.wins++; else if (r.result === "LOSS") s.losses++; else s.pushes++;
          }
        }
      });
      (r.qualityReasons || []).forEach(function (q) { reasonTotals[q] = (reasonTotals[q] || 0) + 1; });
    });
    var list = Object.keys(scopes).sort().map(function (k) {
      var s = scopes[k];
      var ve = Object.keys(s.verifiedSettledEvents).length;
      return {
        scope: s.scope, level: s.competitionId === null && /\|\*\|/.test(s.scope) ? "league" : "competition",
        league: s.league, competitionId: s.competitionId, market: s.market,
        rows: s.rows, uniqueEvents: Object.keys(s.events).length, settledEvents: Object.keys(s.settledEvents).length,
        verifiedSettledEvents: ve, play: s.play, noPlay: s.noPlay, wins: s.wins, losses: s.losses, pushes: s.pushes,
        withLine: s.withLine, l10Complete: s.l10Complete, l5Only: s.l5Only,
        verified: s.verified, partial: s.partial, quarantined: s.quarantined, unrepairable: s.unrepairable,
        disabledScopeRows: s.disabledScopeRows, tier: tierOf(ve)
      };
    });
    var uniq = {}, settledUniq = {}, verifiedSettledUniq = {};
    rows.forEach(function (r) {
      uniq[r.eventKey] = 1;
      if (r.settled) settledUniq[r.eventKey] = 1;
      if (r.settled && r.quality === STATUS.VERIFIED) verifiedSettledUniq[r.eventKey] = 1;
    });
    var byStatus = rows.reduce(function (a, r) { a[r.quality] = (a[r.quality] || 0) + 1; return a; }, {});
    return {
      totals: {
        rows: rows.length, uniqueEvents: Object.keys(uniq).length,
        settledEvents: Object.keys(settledUniq).length, verifiedSettledEvents: Object.keys(verifiedSettledUniq).length,
        byStatus: byStatus, qualityReasonCounts: reasonTotals
      },
      tiers: TIERS,
      scopes: list
    };
  }


  /* frozen: the dates of the parts from an earlier look at the same question; they hold until there are twice as many games */
  function chronoSplit(rows, frozen) {
    var evMs = {};
    rows.forEach(function (r) { if (!(r.eventKey in evMs) || r.eventMs < evMs[r.eventKey]) evMs[r.eventKey] = r.eventMs; });
    var events = Object.keys(evMs).sort(function (a, b) { return evMs[a] - evMs[b] || (a < b ? -1 : 1); });
    var n = events.length, c1 = Math.floor(n * SPLIT.train), c2 = Math.floor(n * (SPLIT.train + SPLIT.validation));
    var part = {}, held = !!frozen && frozen.trainEndMs > 0 && frozen.validationEndMs > frozen.trainEndMs && n < 2 * frozen.events;
    /* games that began at the same moment stay together: nobody knew the one result before the other game */
    events.forEach(function (e, i) { part[e] = i && evMs[e] === evMs[events[i - 1]] ? part[events[i - 1]] : i < c1 ? "train" : i < c2 ? "validation" : "forward"; });
    if (held) events.forEach(function (e) { part[e] = evMs[e] <= frozen.trainEndMs ? "train" : evMs[e] <= frozen.validationEndMs ? "validation" : "forward"; });
    var lastOf = function (names) { var m = null; events.forEach(function (e) { if (names.indexOf(part[e]) >= 0) m = evMs[e]; }); return m; };
    var out = { train: [], validation: [], forward: [], boundaries: { trainEndMs: lastOf(["train"]), validationEndMs: lastOf(["train", "validation"]) }, events: n };
    rows.forEach(function (r) { out[part[r.eventKey]].push(r); });
    return out;
  }

  function perEvent(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0 });
      a.s += v; a.n++;
    });
    return Object.keys(acc).sort().map(function (k) { return acc[k].s / acc[k].n; });
  }


  function rowWin(r) { return r.result === "WIN" ? 1 : r.result === "LOSS" ? 0 : null; }
