/* PART of index.html. Inside installIHAutonomousLearner, piece 6 of 16. */
  function ihALActualForMarket(m, scores, competition) {
    const mk = String(m && m.marketKey || "").toLowerCase();
    if (!scores) return null;
    if (mk === "ft") return Number.isFinite(scores.fullTotal) ? scores.fullTotal : null;
    if (mk === "p1" || mk === "q1") return Number.isFinite(scores.p1Total) ? scores.p1Total : null;
    if (["team_a", "team_b", "handicap", "winner"].includes(mk) && scores.roleA === "unknown") return null;
    if (mk === "team_a") return Number.isFinite(scores.teamAScore) ? scores.teamAScore : null;
    if (mk === "team_b") return Number.isFinite(scores.teamBScore) ? scores.teamBScore : null;
    if (mk === "winner") {
      if (scores.officialWinner === "home") return scores.roleA === "home" ? 1 : -1;
      if (scores.officialWinner === "away") return scores.roleA === "away" ? 1 : -1;
      return null;
    }
    if (mk === "handicap") return Number.isFinite(scores.finalTeamAMargin) ? scores.finalTeamAMargin : null;
    return null;
  }
  function ihALScoreResult(m, actualValue) {
    const side = String(m && m.side || "").toUpperCase();
    const line = ihALNum(m && m.line);
    if (actualValue == null || !Number.isFinite(Number(actualValue))) return null;
    if (side === "OVER" || side === "UNDER") {
      if (line == null) return null;
      if (Math.abs(Number(actualValue) - line) < 1e-9) return "PUSH";
      const overWins = Number(actualValue) > line;
      return ((side === "OVER") === overWins) ? "WIN" : "LOSS";
    }
    if (side === "TEAM_A" || side === "TEAM_B") {
      const mk = String(m.marketKey || "").toLowerCase();
      if (mk === "winner" || mk === "handicap") {
         if (mk === "handicap" && line == null) return null;
         
        const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);
        if (Math.abs(judgedMargin) < 1e-9) return "PUSH";
        const aWins = judgedMargin > 0;
        return ((side === "TEAM_A") === aWins) ? "WIN" : "LOSS";
      }
    }
    return null;
  }
   
  function ihALEarlyActual(m, batch, competition, final) {
    try {
      const mk = String(m && m.marketKey || "").toLowerCase();
      if (mk !== "p1" && mk !== "q1") return null;
      const status = competition.status || {}, period = Number(status.period || 0);
      const text = [status.type && status.type.name, status.type && status.type.description, status.type && status.type.shortDetail].filter(Boolean).join(" ");
      const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(batch.league || "") : 3;
      if (!isPickPeriodComplete(mk, period, false, !!final, regP, status.displayClock, text)) return null;
      if (!final && !ihEarlySure(batch.eventId, mk, competition)) return null;
      const [ home, away ] = ihALSides(competition.competitors) || [];
if (!home || !away) return null;
const n = v => { const raw = v && typeof v === "object" ? (v.value != null ? v.value : v.displayValue) : v; if (raw == null || typeof raw === "boolean" || String(raw).trim() === "") return NaN; const x = Number(raw); return Number.isFinite(x) && x >= 0 ? x : NaN; };
      const h = n((home.linescores || [])[0]), a = n((away.linescores || [])[0]);
      return Number.isFinite(h) && Number.isFinite(a) ? h + a : null;
    } catch (_e) { return null; }
  }
const ihALRecheckable = m => !!m && m.forecastErrorFinalVerified === true && !!m.result && m.manualSettlement !== true && m.settlementSource !== "manual" && !/manually/i.test(String(m.settlementNote || "")) && !(m.corrections >= 3) && ihInRecheck(m.settledAt);
window.ihALRecheckable = ihALRecheckable;
function ihALSettleFromCompetition(eventId, competition, gameFinal) {
    try {
      const final = !!(gameFinal || (typeof ihIsCompetitionFinalStatus === "function" && ihIsCompetitionFinalStatus(competition)));
      if (!eventId || !competition) return false;
      const eid = String(eventId), kind = ihNotPlayedKind(competition.status);
      if (kind || ihCompetitionNotPlayed(competition.status)) {
        /* a match that was never played closes its open markets without a grade; one that may still be played waits 48 hours */
        const voided = g_ihAL.batches.filter((b) => String(b.eventId || "") === eid && b.markets && b.markets.some((m) => m && !m.result) && (kind === "now" || kind === "wait" && Number(b.eventDateMs) > 0 && Date.now() - Number(b.eventDateMs) > IH_SETTLE_POSTPONE_VOID_MS));
        voided.forEach((batch) => {
          batch.markets.forEach((m) => { if (m && !m.result) { m.result = "VOID"; m.actualValue = null; m.settledAt = ihALNowIso(); m.settlementNote = "Match cancelled, abandoned, forfeited or postponed past 48h; market voided, not graded."; } });
          batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
          batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
          batch.status = "SETTLED";
        });
        if (!voided.length) return false;
        ihALInvalidateCaches(true);
        voided.forEach((b) => ihALSaveBatch(b));
        g_ihAL.lastNotice = "Voided " + voided.length + " saved prediction run(s) for event " + eid + " (match not played).";
        ihALSaveMeta(); ihALNotify();
        return true;
      }
      /* Design: a first-period result may have been saved while the game was running, so the final looks at it again. */
      const wrongEarly = (m, batch) => {
        if (!final || !m || !/^(WIN|LOSS|PUSH)$/.test(String(m.result || "")) || m.manualSettlement === true) return false;
        if (ihInRecheck(m.settledAt) && !(m.corrections >= 3)) {
          const sc = ihALCompetitionScores(batch, competition), now2 = sc ? ihALActualForMarket(m, sc, competition) : null;
          if (now2 != null && Number.isFinite(Number(now2))) return Number(now2) !== Number(m.actualValue);
        }
        if (!/^[pq]1$/.test(String(m.marketKey || "").toLowerCase())) return false;
        const real = ihALEarlyActual(m, batch, competition, true);
        return real != null && Number.isFinite(Number(real)) && Number(real) !== Number(m.actualValue);
      };
      const matching = g_ihAL.batches.filter((b) => String(b.eventId || "") === eid && b.markets && b.markets.some((m) => !m.result || wrongEarly(m, b)));
      if (!matching.length) return false;
      const changed = [];
      matching.forEach((batch) => {
        const scores = ihALCompetitionScores(batch, competition);
        if (!scores) return;
        const before = JSON.stringify(batch.markets.map((m) => [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null]));
        batch.markets.forEach((m) => {
          if (m.result && !wrongEarly(m, batch)) return;
          if (String(m.marketKey || "").toLowerCase() === "winner_total") {
            if (final) { m.result = "VOID"; m.settledAt = ihALNowIso(); m.settlementNote = "Winner & Over/Under is no longer predicted; row closed without a grade."; }
            return;
          }
          if (m.settlementNote) m.settlementNote = null;
          let actual = final ? ihALActualForMarket(m, scores, competition) : ihALEarlyActual(m, batch, competition, false);
          if (final && (actual == null || !Number.isFinite(Number(actual)))) actual = ihALEarlyActual(m, batch, competition, true);
          if (!final && (actual == null || !Number.isFinite(Number(actual)))) return;  
          if (actual == null || !Number.isFinite(Number(actual))) {
            m.settlementNote = "Final event found; this market needs unsupported period/player data or a manual market value.";
            return;
          }
          if (m.result) { m.correctedFrom = { result: m.result, actualValue: m.actualValue, at: ihALNowIso() }; m.corrections = (Number(m.corrections) || 0) + 1; }
          m.actualValue = Number(actual);
          m.settledAt = ihALNowIso();
          const res = ihALScoreResult(m, actual);
          if (!res && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && !m.forecastOnly) { m.actualValue = null; m.settledAt = null; m.settlementNote = "The score is known, but this pick has no side or line to judge it by. It stays open."; return; }
          m.result = res || "OBSERVED";
          if (!res) m.settlementNote = "Actual market value recorded; no directional side/line was available to grade.";
          else m.settlementNote = null;
        });
        batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
        batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
        batch.status = batch.markets.every((m) => !!m.result) ? "SETTLED" : (batch.settledMarketCount ? "PARTLY SETTLED / NEEDS DATA" : "PENDING / NEEDS DATA");
        const after = JSON.stringify(batch.markets.map((m) => [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null]));
        if (after !== before) changed.push(batch);
      });
      if (changed.length) ihALInvalidateCaches(true);
      changed.forEach((b) => ihALSaveBatch(b));
      if (changed.length) {
        g_ihAL.lastNotice = "Auto-settled " + changed.length + " saved prediction run(s) for event " + eid + ". NO PLAY markets were graded too.";
        ihALSaveMeta();
        ihALScheduleTraining();
        ihALNotify();
      }
      return changed.length > 0;
    } catch (e) {
      try { if (typeof engineDebug === "function") engineDebug("IHAL: settlement failed", { error: String(e && e.message || e), eventId }); } catch (_e) {}
      return false;
    }
  }
  function ihALRecordPregameEligible(batch, market) {
    if (!batch || !market || batch.eventDateMs == null || batch.capturedAtMs == null) return false;
    if (batch.capturedAtMs >= batch.eventDateMs) return false;
    if (!batch.eventDateVerified || !batch.eventIdVerified || batch.eventIdentityVerified === false || batch.homeAwayReversedWarning) return false;
    if (typeof ihALBatchCompetitionId === "function" && !ihALBatchCompetitionId(batch)) return false;
    if (!market.marketKey || !IH_AL_MARKETS.has(String(market.marketKey).toLowerCase())) return false;
    if (["team_a", "team_b", "h1_team_a", "h1_team_b", "winner", "handicap"].includes(String(market.marketKey).toLowerCase()) && !["home", "away"].includes(batch.roleA)) return false;
    return true;
  }
  function ihALHasLine(m) { const v = m && m.line; return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); }
  window.ihALHasLine = ihALHasLine;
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
  function ihALEvaluateMultiplier(events, multiplier) {
    const eventScores = events.map((e) => ihALScoreEventAtMultiplier(e, multiplier));
    const active = eventScores.filter((e) => e.selected > 0);
    return {
      utility: eventScores.reduce((s, e) => s + e.score, 0) / Math.max(1, eventScores.length),
      selectedEvents: active.length,
      selectedMarkets: active.reduce((s, e) => s + e.selected, 0),
      hitRate: active.reduce((s, e) => s + e.win, 0) / Math.max(1, active.reduce((s, e) => s + e.win + e.loss, 0)),
      eventScores
    };
  }
