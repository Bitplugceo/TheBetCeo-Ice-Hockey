/* PART of index.html. */
    emptyEl.textContent = TableView.empty(savedCount || visiblePicks.length, window.__ihTrkSrc);
    wrapEl.style.display = "block";
    g_trackerRenderToken++;  
    bodyEl.innerHTML = "";
    return;
  }
  emptyEl.style.display = "none";
  wrapEl.style.display = "block";
  const _renderTok = ++g_trackerRenderToken;
   
  requestAnimationFrame(() => {
    if (_renderTok !== g_trackerRenderToken) return;  
     
    const _refocus = ihKeepFocus(bodyEl);
bodyEl.innerHTML = displayPicks.map(p => {
        const status = String(p.resultStatus || "pending").toLowerCase();
         
         
        const _liveInfoRaw =
          status === "pending" && p.eventId ? g_liveGameStatus.get(p.eventId) : null;
        const _liveInfo = ihLiveNormalizeInfo(_liveInfoRaw);
         
        const statusClass =
          status === "win"
            ? "track-win"
            : status === "loss"
              ? "track-loss"
              : status === "push"
                ? "track-push"
                : _liveInfo
                  ? "pred-noplay"
                  : "track-pending";
         
        const grade = ihTrackedNoPlay(p) ? "NaN" : (ihNormalizeGradeLabel(p.confidenceGrade || p.confidence || "") || "NaN");
        const leagueShown = TableView.shown(ihLeagueDisplayName(p.league));
        const leagueCell = leagueShown === "NaN" ? '<span style="text-transform:none">NaN</span>' : safeText(leagueShown.toUpperCase());
        const encSig = ihSigEncode(p.signature || makeTrackedSignature(p) || "");
        let statusHtml = "";
         
        if (status === "pending") {
          const settleSig = p.signature || makeTrackedSignature(p) || "";
           
          const pId = "settle-" + Array.from(settleSig).reduce(
            (h, ch) => ((h << 5) - h + ch.charCodeAt(0)) | 0,
            0,
          ).toString(36).replace("-", "n");
          const gameTs = safeParseDate(p.eventDate || p.createdAt);
          const isZombie = TableView.stale(gameTs);
           
          const _liveClockLabel = _liveInfo
            ? _liveInfo.clock === "INT"
              ? "INT"
              : (() => {
                   
                  const _pLabel = ihLivePeriodTag(_liveInfo);
                  return _pLabel === "LIVE" ? "LIVE" : `${_pLabel} ${_liveInfo.clock}`;
                })()
            : null;
          const _pendingLabel = isZombie ? "STALE" : _liveClockLabel ? "" : "PENDING";
           
           
          const _liveBlock = _liveClockLabel
            ? (() => {
                 
                const _regP2 = getLeagueRegulationPeriods(_liveInfo.league || "");
                const _curP2 = ihLiveEffectivePeriod(ihLiveNormalizeInfo({ ..._liveInfo, eventId: p.eventId }));
                 
                 
                const safeClock = escapeHtml(ihLiveClockText(ihLiveNormalizeInfo({ ..._liveInfo, eventId: p.eventId })));  
                const _lq = g_ihLiveQ.get(String(p.eventId)) || _liveInfo.qScores || {};
                const _qH2 = _lq.home || [], _qA2 = _lq.away || [];
                
