/* PART of index.html. */
const completed = ihIsCompetitionFinalStatus(comp);
         
        if (completed) {
          g_liveGameStatus.delete(eid);
          didChange = true;
           
          if (typeof settlePendingPicksFromCompetition === "function") {
            const _fin = settlePendingPicksFromCompetition(eid, comp, true);
            if (_fin) didChange = true;
          }
          return;
        }
        const state = String(comp?.status?.type?.state || "");
        const statusName = String(comp?.status?.type?.name || "");
        const clock = String(comp?.status?.displayClock || "");
        const period = Number(comp?.status?.period || 0);
        const _liveMeta = isCompetitionLive(comp && comp.status);
        ihLiveRemember(eid, comp);  
        const isHalf = !!_liveMeta.half || /END_PERIOD/.test(statusName);
        const isLive = !!_liveMeta.live;
         
        if (isLive) {
          const existing = g_liveGameStatus.get(eid);
          const newClock = isHalf ? "INT" : clock;
           
          if (existing?._expiredAt && existing.period === period && existing.clock === newClock && Date.now() - existing._expiredAt > 5 * 60 * 1000) {
            g_liveGameStatus.delete(eid);
            didChange = true;
            return;
          }
          const _pCompetitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
const _pHome = _pCompetitors.find((c) => c.homeAway === "home");
          const _pAway = _pCompetitors.find((c) => c.homeAway === "away");
          const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;
          const _pAwayScore = _pAway ? parseFloat(_pAway.score) || 0 : null;
           
          if (!existing || existing.period !== period || existing.clock !== newClock) {
             
            g_liveGameStatus.set(eid, {
              period,
              clock: newClock,
              statusName,
              league,
              capturedAt: Date.now(),
              clockFrozen: false,
              homeScore: _pHomeScore,
              awayScore: _pAwayScore,
              _expiredAt: null,
            });
            didChange = true;
             
          }   else if (existing && !existing._expiredAt && newClock !== "INT") {
             
            if (!existing.clockFrozen) {
              existing.clockFrozen = true;
              didChange = true;
            }
             
            if (
              _pHomeScore !== null &&
              (existing.homeScore !== _pHomeScore || existing.awayScore !== _pAwayScore)
            ) {
              existing.homeScore = _pHomeScore;
              existing.awayScore = _pAwayScore;
              didChange = true;
            }
             
          }
          /* Design: every look at a running game may settle, also when nothing changed since the last one: in the break the score stands still, and the second look is the one that counts */
          if ((isHalf || Number(period || 0) >= 1) && settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
        } else if (state === "pre") {
g_liveGameStatus.delete(eid);
didChange = true;
}
} catch (one) { engineDebug("live game skipped", { event: String(eid), error: one?.message || String(one) }); }
});
    } catch (err) {
      engineDebug("live game status update failed", { error: err?.message || String(err) });
    }
  }));
  if (aside()) return;
  if (didChange) renderTrackedPicks();
  scheduleLiveClockPoll();
  } catch (_pollErr) {
    engineDebug("pollLiveGameClocks failed — rescheduling", { error: _pollErr?.message || String(_pollErr) });
    if (!aside()) scheduleLiveClockPoll();
  } finally {
    if (_liveClockPollAbort === mine) _liveClockPollInFlight = false;
  }
}
