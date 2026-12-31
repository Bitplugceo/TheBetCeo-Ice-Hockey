/* PART of index.html. */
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
         
