/* PART of index.html. */
 
function rebuildTrackerStats() {
  const all = getCanonicalTrackedPicksPool();
   
  /* a bet that was given back is no result */
  const _settledForDivergence = all.filter((p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()) && !TableView.isVoid(p),
  );
   
  const _divergent = _settledForDivergence.filter(
    (p) =>
      p.engineResultStatus &&
      String(p.engineResultStatus).toLowerCase() !== String(p.resultStatus).toLowerCase(),
  );
  const _rec = ihTrackerRecord(all);
   
  AppState.tracker.state.stats = {
    total: all.length,
    settled: _rec.settled,
    wins: _rec.wins,
    losses: _rec.losses,
    pushes: _rec.pushes,
    engineDivergenceCount: _divergent.length,
    engineDivergenceRate: _settledForDivergence.length
      ? parseFloat(((_divergent.length / _settledForDivergence.length) * 100).toFixed(1))
      : null,
  };
  g_ihDerivedStale = true;
   
  try {
     
const _settledSorted = _settledForDivergence.slice().sort((a, b) => getTrackedPickTimeMs(b) - getTrackedPickTimeMs(a));
    const _recentWindow = _settledSorted.slice(0, 30);
     
    if (_recentWindow.length >= 30) {
      const _recentWins = _recentWindow.filter((p) => String(p.resultStatus).toLowerCase() === "win").length;
       
      const _recentDecisive = _recentWindow.filter(
        (p) => String(p.resultStatus).toLowerCase() === "win" || String(p.resultStatus).toLowerCase() === "loss",
      ).length;
      const _recentWinRate = _recentDecisive > 0 ? (_recentWins / _recentDecisive) * 100 : null;
       
      if (ihStrictFinite(_recentWinRate) && _recentWinRate < 48) {
         
        if (!window.g_winRateAlertFired) {
          window.g_winRateAlertFired = true;
           
          engineDebug("WARN: Win rate below 48% over last 30 settled picks", {
            winRatePct: _recentWinRate.toFixed(1),
            decisive: _recentDecisive,
          });
        }
      }   else {
        window.g_winRateAlertFired = false;
      }
    }
  } catch (_alertErr) {
    engineDebug("win-rate alert check failed", { error: _alertErr?.message || String(_alertErr) });
  }
  try { if (typeof ihLrScheduleRefresh === "function") ihLrScheduleRefresh(); } catch (_lrE) {}
  return AppState.tracker.state.stats;
}
 
 
 

 
 

function ihStoredScoreImplausible(p) {
  if (!p) return false;
  const st = String(p.resultStatus || "pending").toLowerCase();
  if (!["win", "loss", "push", "no_play_settled"].includes(st)) return false;
  const raw = p.actualScore;
  const txt = String(raw == null ? "" : raw).trim();
  if (txt.toUpperCase() === "VOID") return false;
  const bad = (a, b) => !Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0;
  const gs = p.gameScore && typeof p.gameScore === "object" ? p.gameScore : null;
  /* one half that is no whole number of at least nothing makes the score impossible too */
  if (gs && [gs.a, gs.b].some((x) => x != null && (String(x).trim() === "" || !Number.isInteger(Number(x)) || Number(x) < 0))) return true;
  if (gs && gs.a != null && gs.b != null && bad(Number(gs.a), Number(gs.b))) return true;
  const m = txt.match(/^(-?\d+(?:\.\d+)?)\s*[-–:]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) return !Number.isInteger(Number(m[1])) || !Number.isInteger(Number(m[2])) || bad(Number(m[1]), Number(m[2]));
   
  if (/^-?\d+(\.\d+)?$/.test(txt)) {
    const mk = String(p.marketKey || "").toLowerCase();
    if (["ft", "team_a", "team_b", "p1", "q1"].includes(mk)) return Number(txt) < 0;
  }
  return false;
}
