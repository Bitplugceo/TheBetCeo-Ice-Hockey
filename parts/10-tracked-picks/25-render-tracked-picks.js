/* PART of index.html. */
function renderTrackedPicks() {
  try { ihOnePick.changed(); ihOnePick.fresh(); } catch (_op) {}

  try {
    if (typeof archiveExpiredTrackedPicks === "function") archiveExpiredTrackedPicks();
  } catch (_archErr) {
    engineDebug("renderTrackedPicks: archive sweep failed", { error: _archErr?.message || String(_archErr) });
  }
  const summaryEl = document.getElementById("trackerSummary");
  const marketSummaryEl = document.getElementById("trackerMarketSummary");
  const emptyEl = document.getElementById("trackerEmpty");
  const wrapEl = document.getElementById("trackedPicksWrap");
  const bodyEl = document.getElementById("trackedPicksBody");
  if (!summaryEl || !emptyEl || !wrapEl || !bodyEl) return;
  try { if (typeof ihRenderWaitingGames === "function") ihRenderWaitingGames(); } catch (_wgE) {}
   
  const active = (Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks
    : []).filter((p) => isRetainedMarketKey(p?.marketKey));
   
  const archived = (Array.isArray(AppState.tracker.state.archivedPicks)
    ? AppState.tracker.state.archivedPicks
    : []).filter((p) => isRetainedMarketKey(p?.marketKey));
   
  




  const _recentArchivedSettled = archived.filter((p) => {
    if (!p) return false;
    const st = String(p.resultStatus || "").toLowerCase();
    return (st === "win" || st === "loss" || st === "push") && isTrackedPickVisibleOnPage(p);
  });
  const allPicks = [...active, ..._recentArchivedSettled];
  const uniquePicksMap = new Map();
   
  allPicks.forEach((p) => {
    const sig = (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(ensureTrackedPickKeys(p))) || makeTrackedSignature(p);
     
    if (
      !uniquePicksMap.has(sig) ||
      getTrackedPickTimeMs(p) > getTrackedPickTimeMs(uniquePicksMap.get(sig))
    ) {
      uniquePicksMap.set(sig, p);
    }
  });

  const _phPending = (p) => !ihTrackerPickOutcome(p) && ["", "pending"].includes(String(p?.resultStatus || "").toLowerCase());
  const _phKey = (p) => (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p)) || makeTrackedSignature(p);
  const _phKept = ihTrackerLook(), _phPendKeys = _phKept.keys || (_phKept.keys = new Set(getCanonicalTrackedPicksPool().filter(_phPending).map(_phKey).filter(Boolean)));
  const _phLive = new Map();
   
  [...active, ...archived].forEach((p) => {
    if (!p) return;
    const k = _phKey(ensureTrackedPickKeys(p));
    if (!k || !_phPendKeys.has(k)) return;
    const cur = _phLive.get(k);
    if (!cur || (!_phPending(cur) && _phPending(p))) _phLive.set(k, p);
  });
  /* Design (owner's order of 23 Dec 2026): a pick that turned to NO PLAY leaves the table at once. It stays saved until its game starts, so it is back when its line is playable again. */
  const _phPendingRows = [..._phLive.values()].filter((p) => p.nowOff !== true && TableView.onPage(safeParseDate(p.eventDate) || safeParseDate(p.createdAt)));
   
  const visiblePicks = [
    ..._phPendingRows,
    ...Array.from(uniquePicksMap.values())
      .filter((p) => !_phPending(p))
      .filter(isTrackedPickVisibleOnPage)
      .filter((p) => p && (p.marketKey === "winner" || getAllowedMarketsForLeague(p.league).has(p.marketKey)))];
  window.__trackerRenderLimit = Math.max(window.__trackerRenderLimit || 50, _phPendingRows.length + 10);
   
  const _shownPicks = ihSortTrackedPicksByStatusAndStartTime(ihSameBetDedupe(visiblePicks).filter(ihTrkSrcOk));
  const displayPicks = _shownPicks.slice(0, window.__trackerRenderLimit);
  if (!_phKept.stats || _phKept.stats !== AppState.tracker.state.stats) { rebuildTrackerStats(); _phKept.stats = AppState.tracker.state.stats; }
  renderTrackerAnalytics();
  renderTrackerDebugPanel();

  /* the buttons stay when the list is drawn again: a button that has the keyboard keeps it */
  if (!document.getElementById("trackerSummaryCounts") || !document.getElementById("ihAutoFilterBar")) summaryEl.innerHTML = '<span id="trackerSummaryCounts"></span>' + ihSrcFilterHtml();
  else { const fresh = document.createElement("div"); fresh.innerHTML = ihSrcFilterHtml(); fresh.querySelectorAll("[data-ih-src]").forEach((n) => { const o = summaryEl.querySelector('[data-ih-src="' + n.getAttribute("data-ih-src") + '"]'); if (o) { o.style.cssText = n.style.cssText; o.setAttribute("aria-pressed", n.getAttribute("aria-pressed")); } }); }
  ihRenderTrackerSummaryHeader();
   
  
   
  if (marketSummaryEl) {
    marketSummaryEl.innerHTML = "";
    marketSummaryEl.style.display = "none";
  }
   
  const savedCount = Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks.length
    : 0;
   
  if (!displayPicks.length) {
    emptyEl.style.display = isTrackerPicksView() ? "block" : "none";
     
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
         
        const grade = ihNormalizeGradeLabel(p.confidenceGrade || p.confidence || "") || "NaN";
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
                

                 
                const _qH3 = _qH2.slice(), _qA3 = _qA2.slice();
                let _liveQi = -1;
                 
                if (Number.isFinite(_liveInfo.homeScore) && Number.isFinite(_liveInfo.awayScore) && _curP2 > 0 && _curP2 <= _regP2 + 100) {
                  const _ci = _curP2 - 1;
                  let _priorH = 0, _priorA = 0, _priorOk = true;
                   
                  for (let _pi = 0; _pi < _ci; _pi++) {
                    const _ph = Number(_qH2[_pi]), _pa = Number(_qA2[_pi]);
                    if (_qH2[_pi] == null || _qA2[_pi] == null || !ihStrictFinite(_ph) || !ihStrictFinite(_pa)) { _priorOk = false; break; }
                    _priorH += _ph; _priorA += _pa;
                  }
                  const _dH = Math.round(_liveInfo.homeScore) - _priorH, _dA = Math.round(_liveInfo.awayScore) - _priorA;
                  if (_priorOk && _dH >= 0 && _dA >= 0) { _qH3[_ci] = _dH; _qA3[_ci] = _dA; _liveQi = _ci; }
                }
                 
                const _maxQ2 = Math.min(Math.max(_curP2, _qH3.length), _regP2 + 100);
                let _qRowsHtml = "";
                const _liveTurned = ihLiveTeamAIsAway(p);
                 
                for (let _qi = 0; _qi < _maxQ2; _qi++) {
                  const _qHv = Number(_qH3[_qi]), _qAv = Number(_qA3[_qi]);
                   
                  if (_qH3[_qi] != null && _qA3[_qi] != null && ihStrictFinite(_qHv) && ihStrictFinite(_qAv) && (_qHv > 0 || _qAv > 0 || _qi === _liveQi)) {
                     
                    const _ql = ihLivePeriodRowLabel(_qi, _regP2);
                     
                    _qRowsHtml += `<div style="font-size:7px;font-weight:900;line-height:1.25;color:var(--text);white-space:nowrap;letter-spacing:0;">${_ql}<span style="display:inline-block;min-width:13px;text-align:right;">${Math.round(_liveTurned ? _qAv : _qHv)}</span>:<span style="display:inline-block;min-width:13px;">${Math.round(_liveTurned ? _qHv : _qAv)}</span></div>`;
                  }
                }
                 
                const _hasLiveScore =
                  Number.isFinite(_liveInfo.homeScore) && Number.isFinite(_liveInfo.awayScore);
                const homeTotal = _hasLiveScore ? Math.round(_liveTurned ? _liveInfo.awayScore : _liveInfo.homeScore) : null;
                const awayTotal = _hasLiveScore ? Math.round(_liveTurned ? _liveInfo.homeScore : _liveInfo.awayScore) : null;
                return `<div style="color:var(--muted);font-size:8px;font-weight:900;line-height:1.0;letter-spacing:0.3px;margin-bottom:1px;">LIVE</div><div style="font-size:12px;font-weight:900;line-height:1.2;margin-bottom:2px;color:var(--tracker-strong);">${_hasLiveScore ? homeTotal + " : " + awayTotal : ""}</div><div style="font-size:6px;font-weight:800;line-height:1.1;margin-bottom:1px;color:var(--muted);white-space:nowrap;"><span style="font-size:5px;">⏰</span><span data-live-clk="${escapeHtml(p.eventId)}"> ${safeClock}</span></div>${_qRowsHtml}`;
              })()
            : "";
          const _settleSigAttr = ihSigEncode(settleSig);
           
          statusHtml = `
        <div class="tracker-disp-toggle" role="button" tabindex="0" data-pid="${pId}" data-settle-sig="${_settleSigAttr}" style="font-weight:900; font-size:10px; cursor:pointer; text-decoration:underline dotted #ccc; ${isZombie ? "color:#ff9800;" : ""}" title="${isZombie ? "Game stale - manual check needed" : _liveClockLabel ? "Live game — click to settle" : "Click to settle"}">${_liveBlock}${_pendingLabel}</div>
        <div id="act-${pId}" style="display:none; flex-direction:column; align-items:center; gap:2px; margin-top:-2px;">
          <div style="font-size:8px; font-weight:900; opacity:0.6; margin-bottom:1px; color:var(--text);">SETTLE</div>
          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="win" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">W</button>
          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="loss" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">L</button>
          <button class="tracker-manual-btn tracker-settle-btn" data-manual-settle="push" data-sig="${encSig}" style="padding:0 !important; width:28px !important; min-width:28px !important; height:16px !important; min-height:16px !important; font-size:9px !important; line-height:16px !important;">P</button>
          <div class="tracker-custom-settle-btn" role="button" tabindex="0" data-sig="${encSig}" style="font-size:8px; text-decoration:underline; cursor:pointer; margin-top:8px; padding:8px 6px; font-weight:800; opacity:0.7;">CUSTOM</div>
        </div>`;
        }   else {
          const encSig = ihSigEncode(p.signature || makeTrackedSignature(p) || "");
          statusHtml = `<div class="tracker-settled-edit-btn" role="button" tabindex="0" data-sig="${encSig}" style="cursor:pointer;" title="Click to edit or revert">${TableView.word(p)}</div>`;
           
          if (p.actualScore) statusHtml += TableView.scoreHtml(p.actualScore); else if (p.soFar && ihEarlySettled(p)) statusHtml += TableView.scoreHtml(p.soFar);
           
          if ([ "win", "loss", "push" ].includes(p.engineResultStatus) && p.engineResultStatus !== status) {
            statusHtml += `<div style="font-size:9px; color:#d91f26; margin-top:2px; font-weight:900;" title="The live in-game calculation disagreed with the final settled result">⚠ MID: ${safeText(String(p.engineResultStatus).toUpperCase())}</div>`;
          }
        }
         
        return `
      <tr>
        <td>${safeText(formatTrackedDate(p.eventDate || p.createdAt))}</td>
        <td style="font-weight:800; text-transform:uppercase; font-size:10px;">${leagueCell}</td>
        <td style="font-weight:900; text-transform:uppercase;">${MatchOpen.link({ league: p.league, id: p.eventId, home: p.homeTeam, away: p.awayTeam, start: p.eventDate }, (p.homeTeam && p.homeTeam !== "—" && p.homeTeam !== "NaN" ? p.homeTeam : "A") + " vs " + (p.awayTeam && p.awayTeam !== "—" && p.awayTeam !== "NaN" ? p.awayTeam : "B"))}</td>
        <td style="font-weight:800;">${safeText(TableView.shown(String(p.marketName || "").split("<")[0]))}</td>
        <td>${safeText(formatPickLine(p.nowOff && p.nowLine != null ? { ...p, line: p.nowLine, lineAtPick: p.nowLine, displayLineUsed: p.nowLine } : p))}</td>
        <td style="white-space: nowrap; font-size: 11px;"><span class="tracker-delete-pick-btn" role="button" tabindex="0" data-sig="${encSig}" style="cursor:pointer;" title="Click to permanently delete this pick">${p.nowOff ? "NO PLAY" : safeText(ihTableText(p))}</span>${ihOnePick.locked(p) ? ' <span class="lock">🔒</span>' : ""}${ihIsAutoPick(p) ? ' <span class="bb-auto-badge" title="Predicted automatically by the whole-slate job" style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:8px;border:1px solid currentColor;opacity:0.8;">AUTO</span>' : ""}${ihOnePick.html(p)}</td>
        <td class="conf-none">${safeText(grade)}${typeof window.ihDqChipHtml === "function" ? window.ihDqChipHtml(p) : ""}</td>
        <td class="${statusClass}"><div class="tracker-status-stack">${statusHtml}</div></td>
      </tr>
    `;
      }).join("");
_refocus();
try {
      const _open = window.__ihTrackerOpenSettle || {};
      const _rows = bodyEl.querySelectorAll(".tracker-disp-toggle[data-settle-sig]");
       
      _rows.forEach(function (tog) {
        const _sig = tog.getAttribute("data-settle-sig") || "";
        if (!_sig || !_open[_sig]) return;
        const act = document.getElementById("act-" + (tog.getAttribute("data-pid") || ""));
         
        if (act) {
          act.style.display = "flex";
          tog.style.display = "none";
        }
      });
    } catch (_openE) {}
     
    if (_shownPicks.length > window.__trackerRenderLimit) {
       
      bodyEl.innerHTML += `
      <tr>
        <td colspan="8" style="padding:10px; text-align:center;">
          <button onclick="window.__trackerRenderLimit += 50; renderTrackedPicks();" style="background:#3a404c; color:#fff; border:none; padding:8px 16px; font-weight:bold; cursor:pointer;">Load More</button>
        </td>
      </tr>
    `;
    }
  });
}
 
/* the button that had the keyboard is found again by its own marks after the table was drawn anew */
function ihKeepFocus(box) {
const el = document.activeElement;
if (!el || el === box || !box.contains(el)) return () => {};
const sel = el.tagName.toLowerCase() + Array.from(el.attributes).filter(a => /^(?:data-|id$|class$)/.test(a.name)).map(a => "[" + a.name + "=" + JSON.stringify(a.value) + "]").join("");
return () => { try { if (document.activeElement === document.body) { const again = box.querySelector(sel); if (again) again.focus({ preventScroll: true }); } } catch (_f) {} };
}
let g_lastRenderedTrackerVersion = null;
/* everything that the report and the debug page show, as one short text */
function ihReportViewKey(view) {
const hash = a => { let h = 0; const t = (Array.isArray(a) ? a : []).map(x => typeof x === "string" ? x : JSON.stringify(x)).join("\n"); for (let i = 0; i < t.length; i++) h = (h << 5) - h + t.charCodeAt(i) | 0; return (a || []).length + ":" + h; };
return [ view, g_trackerState.updatedAt, document.getElementById("leagueSelect")?.value || "", hash(AppState.debug && AppState.debug.engineLog), hash(AppState.debug && AppState.debug.trackerLog) ].join("|");
}
