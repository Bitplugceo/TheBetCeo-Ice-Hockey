/* PART of index.html. */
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
           
