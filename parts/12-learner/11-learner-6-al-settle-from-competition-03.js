/* PART of index.html. Inside installIHAutonomousLearner, piece 6 of 16. */
  function ihALLatestByEventMarket(markets, predicate) {
    const by = new Map();
    markets.forEach((row) => {
      if (!row || !predicate(row.batch, row.market)) return;
const game = row.batch.eventKey || row.batch.eventId || row.batch.id;
if (!game) return;
if (!row.batch.eventKey) row = Object.assign({}, row, { batch: Object.assign({}, row.batch, { eventKey: game }) });
      const k = [ihALBatchCompetitionId(row.batch) || row.batch.league || "", row.batch.seasonId || "", row.batch.eventKey, String(row.market.marketKey || "").toLowerCase()].join("|");
      if (!(row.batch.eventKey || row.batch.eventId || row.batch.id)) return; /* a game without any name is left out */
      const prior = by.get(k);
      const hl = ihALHasLine(row.market), hp = prior ? ihALHasLine(prior.market) : false;
      if (!prior || (hl && !hp) || (hl === hp && row.batch.capturedAtMs > prior.batch.capturedAtMs)) by.set(k, row);
    });
    return Array.from(by.values()).sort((a, b) => a.batch.eventDateMs - b.batch.eventDateMs);
  }
  function ihALAllMarketRows() {
    if (ihALMarketRowsCache) return ihALMarketRowsCache;
    const out = [];
    g_ihAL.batches.forEach((batch) => (batch.markets || []).forEach((market) => out.push({ batch, market })));
    ihALMarketRowsCache = out;
    return out;
  }
  function ihALAllTrainingRows(marketKey) {
    const cacheKey = marketKey ? String(marketKey).toLowerCase() : "*";
    if (ihALTrainingRowsCache.has(cacheKey)) return ihALTrainingRowsCache.get(cacheKey);
    const rows = ihALLatestByEventMarket(ihALAllMarketRows(), (b, m) => {
      if (!ihALRecordPregameEligible(b, m) || !window.ihOwnFormula(m)) return false;
      if (marketKey && String(m.marketKey).toLowerCase() !== cacheKey) return false;
      return m.actualValue != null && ihALNum(m.baseProjection) != null && !!m.settledAt &&
        Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""));
    });
    ihALTrainingRowsCache.set(cacheKey, rows);
    return rows;
  }
  function ihALGateAllowedForThreshold(m) {
    return !!m && (m.gateClass === "PLAY" || m.gateClass === "THRESHOLD_BLOCK") &&
      m.side && ihALNum(m.edge) != null && ihALNum(m.baseThreshold) != null &&
      ["WIN", "LOSS", "PUSH"].includes(String(m.result || "").toUpperCase());
  }
  function ihALGetThresholdEvents(bucket) {
    if (ihALThresholdEventsCache.has(bucket)) return ihALThresholdEventsCache.get(bucket);
    const rows = ihALLatestByEventMarket(ihALAllMarketRows(), (b, m) => {
      if (!ihALRecordPregameEligible(b, m) || !ihALGateAllowedForThreshold(m) || !window.ihOwnFormula(m)) return false;
      return ihALBucket(m.marketKey) === bucket;
    });
    const by = new Map();
    rows.forEach((r) => {
      const k = r.batch.eventKey || r.batch.eventId || r.batch.id;
if (!k) return;
if (!by.has(k)) by.set(k, { key: k, eventDateMs: r.batch.eventDateMs, records: [] });
      by.get(k).records.push(r);
    });
    const result = Array.from(by.values()).sort((a, b) => a.eventDateMs - b.eventDateMs);
    ihALThresholdEventsCache.set(bucket, result);
    return result;
  }
  function ihALScoreEventAtMultiplier(event, multiplier) {
    let sum = 0, selected = 0, win = 0, loss = 0;
multiplier = ihALNum(multiplier);
const recs = multiplier > 0 ? event.records || [] : [];
    recs.forEach((r) => {
      const m = r.market;
      const base = ihALNum(m.baseThreshold), edge = ihALNum(m.edge), addon = ihALNum(m.thresholdAddon) || 0;
      if (m.thresholdKind === "probability") {
        const wp = ihALNum(m.winProbability), push = ihALNum(m.pushProbability) || 0;
        if (base == null || wp == null) return;
        if (wp / Math.max(1e-9, 1 - push) + 1e-9 < 0.5 + (base - 0.5) * multiplier) return;
      } else {
        if (base == null || edge == null) return;
        const threshold = base * multiplier + addon;
        if (Math.abs(edge) + 1e-9 < threshold) return;
      }
      const ret = ihLineScore(m.result);
      if (ret == null) return;
      selected++;
      sum += ret;
      if (ret > 0) win++; else if (ret < 0) loss++;
    });
    return { score: sum / Math.max(1, selected), selected, win, loss };
  }
  function ihALBootCi(diffs, nBoot) {
diffs = (Array.isArray(diffs) ? diffs : []).map(ihALNum).filter(v => v != null);
    if (!Array.isArray(diffs) || !diffs.length) return { mean: 0, low: 0, high: 0 };
    const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    const boots = [];
    let seed = 1234567 + diffs.length * 31;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const count = Math.max(200, Number(nBoot) || 400);
    for (let j = 0; j < count; j++) {
      let s = 0;
      for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)];
      boots.push(s / diffs.length);
    }
    boots.sort((a, b) => a - b);
    return { mean, low: boots[Math.floor(count * 0.025)] ?? mean, high: boots[Math.floor(count * 0.975)] ?? mean };
  }
