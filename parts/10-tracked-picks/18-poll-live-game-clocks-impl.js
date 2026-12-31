/* PART of index.html. */
 
function ihLivePeriodRowLabel(periodIndex, regulationPeriods) {
  const i = Number(periodIndex), regP = Number(regulationPeriods);
  if (!Number.isInteger(i) || i < 0 || !Number.isInteger(regP) || regP < 1) return "";
  if (i < regP) return `P${i + 1}`;
  return ihLiveOvertimeLabel(i - regP + 1);
}
 
function ihLivePeriodTag(info) {
   
  const liveInfo = ihLiveNormalizeInfo(info);
  const regP = getLeagueRegulationPeriods((liveInfo && liveInfo.league) || "");
  if (regP !== 3) return liveInfo && liveInfo.clock === "INT" ? "INT" : "LIVE";
  const p = ihLiveEffectivePeriod(liveInfo);
  if (liveInfo && liveInfo.clock === "INT") return "INT";
  if (p <= 0) return "LIVE";
   
  if (p > regP) return ihLiveOvertimeLabel(p - regP);
  return "P" + p;
}

 
 
 
function ihLiveClockText(info) {
  if (!info) return "LIVE";
  const tag = ihLivePeriodTag(info);
  if (tag === "HT" || tag === "LIVE") return tag;
  const regP = getLeagueRegulationPeriods(info.league || "");
  if (regP !== 3) return tag;
  const p = ihLiveEffectivePeriod(info);
  const clk = String(info.clock || "").trim();
   
  let secs = clk ? parseClockToSeconds(clk) : null;
   
  if (secs === 0) {
    if (regP >= 4 && p === regP / 2) return "HT";
    if (p < regP) return "End " + tag;
    return tag + " 0:00";
  }
  return clk && secs !== null ? tag + " " + (clk.includes(":") ? clk : secondsToClock(secs)) : tag;
}
 
function _tickLiveClocks() {
  if (document.hidden) return;
   
  if (g_liveGameStatus.size === 0) {
    stopLiveClockTicker();
    return;
  }
  const expiredEventIds = [];
   
  document.querySelectorAll("[data-live-clk]").forEach((el) => {
    const eid = el.dataset.liveClk;
    const info = g_liveGameStatus.get(eid);
    if (!info) return;
     
     
    const txt = " " + ihLiveClockText(ihLiveNormalizeInfo({ ...info, eventId: eid }));
    if (el.textContent !== txt) el.textContent = txt;
     
    const regP = getLeagueRegulationPeriods(info.league || "");
    const secs = parseClockToSeconds(info.clock);
     
    if (regP === 3 && Number(info.period || 0) >= regP && secs === 0 && !info._expiredAt) {
      info._expiredAt = Date.now();
      expiredEventIds.push(eid);
    }
  });
   
  if (expiredEventIds.length && !g_refreshTrackedPicksInFlight) {
    setTimeout(() => refreshTrackerInBackground(true), 2000);
  }
}
 
function startLiveClockTicker() {
  stopLiveClockTicker();
  if (g_liveGameStatus.size === 0) return;
  _liveTickTimer = setInterval(_tickLiveClocks, 1000);
}
 
function stopLiveClockTicker() {
   
  if (_liveTickTimer) {
    clearInterval(_liveTickTimer);
    _liveTickTimer = null;
  }
}

 
 
