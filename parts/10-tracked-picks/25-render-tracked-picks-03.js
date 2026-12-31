/* PART of index.html. */

                 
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
       
