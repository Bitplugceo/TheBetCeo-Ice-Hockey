/* PART of index.html. */
async function refreshTrackedPickResults() {
   
   
  try {
     

  } catch (_tmBf) {}
   
  try {
    const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks : [];
     
    const archived = Array.isArray(g_trackerState.archivedPicks)
      ? g_trackerState.archivedPicks
      : [];
    const allBuckets = [...active, ...archived];
     
    if (!allBuckets.length) {
      renderTrackedPicks();
      return;
    }
    let changed = false;
    const changedPicks = [];
     
    const _askNow = Date.now();
    const pendingPicks = allBuckets.filter(
      (p) =>
        p &&
        p.eventId &&
        (!p.resultStatus || p.resultStatus === "pending") &&
        isTrackerSupportedLeague(p.league) &&
        ihTrackerResultDue(p, _askNow),
    );
    pendingPicks.forEach((p) => g_ihResultAskedAt.set(String(p.eventId), _askNow));
     
    const earlyPicks = ihEarlyToCheck(allBuckets, _askNow), askPicks = pendingPicks.concat(earlyPicks, ihFinalToCheck(allBuckets, _askNow));
    if (askPicks.length) {
       
      const _hockeyKey = (league, eventId) => `${(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim())}:${eventId}`;
      const eventEntries = [
        ...new Map(
          askPicks
            .map((p) => {
              if (!(window.isIceHockeyLeague && window.isIceHockeyLeague(p.league))) return null;
              if (!/^\d+$/.test(String(p.eventId || ""))) return null;
              return [_hockeyKey(p.league, p.eventId), { league: p.league, eventId: p.eventId }];
            })
            .filter(Boolean),
        ).values()];
      const _rdPool = ihRdLimiter(IH_RD_FETCH_POOL);
       
      const eventResults = await Promise.all(
        eventEntries.map((entry) => _rdPool(async () => {
          let competition = null;
          try { competition = await fetchHockeyCompetitionForEvent(entry.eventId); } catch (_srRequestError) { competition = null; }
          return [_hockeyKey(entry.league, entry.eventId), competition ? { header: { competitions: [competition] }, _hockeyFeed: true } : null];
        })),
      );
      const eventMap = new Map(eventResults);
      /* Design: the same final corrects the pick and the learner's record of the game. */
      new Map(earlyPicks.map((p) => [_hockeyKey(p.league, p.eventId), String(p.eventId)])).forEach((id, key) => {
        const c = eventMap.get(key)?.header?.competitions?.[0];
        if (c && ihIsCompetitionFinalStatus(c) && window.settlePendingPicksFromCompetition(id, c, true)) changed = true;
      });
      const _liveByKey = new Map();
       
      [...(g_trackerState.archivedPicks || []), ...(g_trackerState.activePicks || [])].forEach((lp) => {
        if (!lp) return;
        const k = makeTrackerActiveMergeKey(lp);
        if (k) _liveByKey.set(k, lp);
      });
      const _seenLive = new Set();
      const livePendingPicks = [];
       
      pendingPicks.forEach((sp) => {
        const lp = _liveByKey.get(makeTrackerActiveMergeKey(sp));
        if (!lp || _seenLive.has(lp)) return;
        if (lp.resultStatus && lp.resultStatus !== "pending") return;  
        _seenLive.add(lp);
        livePendingPicks.push(lp);
      });
       
      livePendingPicks.forEach((pick) => {
         
        const data = eventMap.get(`${(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league || "") : String(pick.league || "").toLowerCase().trim())}:${pick.eventId}`);
        const competition = data?.header?.competitions?.[0];
        const _dbgKey = `${pick.league}:${pick.eventId}:${pick.marketKey}`;
         
        if (!data) {
           
          g_settlementDebugLog.set(_dbgKey, {
            pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
            eventId: pick.eventId,
            status: "❌ NO API RESPONSE",
            apiFinal: false,
            clock: null,
            period: null,
            settled: null,
            actual: null,
            line: pick.lineAtPick || pick.line,
            ts: ihFmt12Time(new Date(), true),
          });
          return;
        }
         
        if (!competition) {
           
          g_settlementDebugLog.set(_dbgKey, {
            pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
            eventId: pick.eventId,
            status: "❌ NO COMPETITION IN RESPONSE",
            apiFinal: false,
            clock: null,
            period: null,
            settled: null,
            actual: null,
            line: pick.lineAtPick || pick.line,
            ts: ihFmt12Time(new Date(), true),
          });
          return;
        }
         
        const apiFinal = ihIsCompetitionFinalStatus(competition);
        const clock = competition?.status?.displayClock;
        const period = competition?.status?.period;
        const stateName = competition?.status?.type?.state;
        const statusName = competition?.status?.type?.name;
        const forceSettle = false;
        const _explicitVoid = typeof ihSettleExplicitVoid === "function" && ihSettleExplicitVoid(pick, competition);
         
        if (apiFinal || forceSettle || _explicitVoid) {
          const settled = settleTrackedPickFromCompetition(pick, competition, !apiFinal);
           
          g_settlementDebugLog.set(_dbgKey, {
            pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
            eventId: pick.eventId,
            status:
              settled && settled !== "pending"
                ? `✅ SETTLED: ${settled.toUpperCase()}`
                : `⚠️ GAME FINAL BUT SETTLED=${settled}`,
            apiFinal,
            clock,
            period,
            stateName,
            statusName,
            settled,
            actual: pick.actualScore,
            line: pick.lineAtPick || pick.line,
            ts: ihFmt12Time(new Date(), true),
          });
           
          if (ihIsCommitSafeSettlementStatus(settled) && pick.resultStatus !== settled) {
            pick.resultStatus = settled;
            pick.settledAt = new Date().toISOString();
            pick.settlementSource = "api";
            pick.settledVersion = ENGINE_MODEL_VERSION;
            pick.updatedAt = pick.settledAt;
            changed = true;
            changedPicks.push(pick);
             
            if (!eventStillHasPendingPicks(pick.eventId, pick)) {
              g_liveGameStatus.delete(pick.eventId);
            }
             
            trackerDebug("auto-settled pick", {
              eventId: pick.eventId,
              market: pick.marketKey,
              result: settled,
              actual: pick.actualScore,
              line: pick.lineAtPick || pick.line,
            });
          }
        }   else {
           
          g_settlementDebugLog.set(_dbgKey, {
            pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
            eventId: pick.eventId,
            status: `⏳ NOT FINAL`,
            apiFinal,
            clock,
            period,
            stateName,
            statusName,
            settled: null,
            actual: null,
            line: pick.lineAtPick || pick.line,
            ts: ihFmt12Time(new Date(), true),
          });
          const _liveMeta = isCompetitionLive(competition && competition.status);
          if (pick.eventId) ihLiveRemember(pick.eventId, competition);  
          const _isLiveNow = !!_liveMeta.live;
           
          if (_isLiveNow && pick.eventId) {
            const _isHalf = !!_liveMeta.half || /END_PERIOD/.test(String(statusName || ""));
            const _existingLive = g_liveGameStatus.get(pick.eventId);
            const _rlCompetitors = competition?.competitors || [];
            const _rlHome = _rlCompetitors.find((c) => c.homeAway === "home");
            const _rlAway = _rlCompetitors.find((c) => c.homeAway === "away");
            const _rlHomeScore = _rlHome ? parseFloat(_rlHome.score) || 0 : null;
            const _rlAwayScore = _rlAway ? parseFloat(_rlAway.score) || 0 : null;
             
            /* Design: a clock that moves again (overtime) is a live game, not one that has ended. */
            const _sameClock = !!_existingLive && _existingLive.period === Number(period || 0) && _existingLive.clock === (_isHalf ? "INT" : String(clock || ""));
            if (!(
              _sameClock && _existingLive._expiredAt && Date.now() - _existingLive._expiredAt > 5 * 60 * 1000
            )) {
               
              g_liveGameStatus.set(pick.eventId, {
                period: Number(period || 0),
                clock: _isHalf ? "INT" : String(clock || ""),
                statusName: String(statusName || ""),
                league: pick.league || "",
                capturedAt: Date.now(),
                clockFrozen: false,
                homeScore: _rlHomeScore,
                awayScore: _rlAwayScore,
                _expiredAt: _sameClock ? _existingLive._expiredAt ?? null : null,
              });
            }
            const _regPeriods = getLeagueRegulationPeriods(pick.league || "");
             
             
            const _periodDone = isPickPeriodComplete(
              pick.marketKey,
              Number(period || 0),
              _isHalf,
              false,
              _regPeriods,
              clock,
              [statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail].filter(Boolean).join(" "),
            );
            const _isPeriodMarket = isPeriodAutoSettleMarket(pick.marketKey);
             
            if (_periodDone && _isPeriodMarket && ihEarlySure(pick.eventId, pick.marketKey, competition)) {
              const midSettled = settleTrackedPickFromCompetition(pick, competition, true);
               
              if (ihIsCommitSafeSettlementStatus(midSettled) && pick.resultStatus !== midSettled) {
                pick.resultStatus = midSettled;
                pick.settledAt = new Date().toISOString();
                pick.settlementSource = "api_period";
                pick.settledVersion = ENGINE_MODEL_VERSION;
                pick.updatedAt = pick.settledAt;
                changed = true;
                changedPicks.push(pick);
                 
                if (!eventStillHasPendingPicks(pick.eventId, pick)) {
                  g_liveGameStatus.delete(pick.eventId);
                }
                 
                g_settlementDebugLog.set(_dbgKey, {
                  pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
                  eventId: pick.eventId,
                  status: `✅ PERIOD SETTLED: ${midSettled.toUpperCase()}`,
                  apiFinal: false,
                  clock,
                  period,
                  settled: midSettled,
                  actual: pick.actualScore,
                  line: pick.lineAtPick || pick.line,
                  ts: ihFmt12Time(new Date(), true),
                });
                 
                trackerDebug("period-settled pick", {
                  eventId: pick.eventId,
                  market: pick.marketKey,
                  result: midSettled,
                  actual: pick.actualScore,
                });
              }
            }
          }
        }
         
        if (g_settlementDebugLog.size > 200) {
           
          const keysToDelete = [...g_settlementDebugLog.keys()].slice(
            0,
            g_settlementDebugLog.size - 150,
          );
          keysToDelete.forEach((k) => g_settlementDebugLog.delete(k));
        }
      });
    }
    const archivedChanged = archiveExpiredTrackedPicks();
     
    if (changed || archivedChanged) {
      g_trackerState.updatedAt = new Date().toISOString();
      rebuildTrackerStats();
      await forceTrackerSaveNow(changedPicks);
       
      renderTrackedPicks();
    }
  } catch (err) {
    console.error("[IH Engine] refresh failed", err);
  }
}
