/* PART of index.html. Inside , piece 2 of 4. */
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

