/* PART of index.html. */
 
async function settleTrackedPick(signature, status) {
   
  let pick = typeof findTrackedPickBySignature === "function"
    ? findTrackedPickBySignature(signature)
    : null;
   
  if (!pick) {
     
    const _sigMatch = (p) =>
      p.signature === signature ||
      (typeof makeTrackedSignature === "function" && makeTrackedSignature(p) === signature);
    pick = (AppState.tracker.state.activePicks || []).find(_sigMatch);
    if (!pick) pick = (AppState.tracker.state.archivedPicks || []).find(_sigMatch);
  }
   
  if (!pick) {
    trackerDebug("manual settle missed pick", { signature, status });
    return false;
  }
  const score = await promptManualSettleValue(pick, status);
  if (score === null) return false;
  const _validation = ihValidateManualSettlementScore(pick, status, score);
  if (!_validation.ok) { alert(_validation.message); return false; }
  return await applyManualSettlementToTrackedPick(signature, status, {
    actualScore: String(score).trim(),
  });
}
 
async function settleTrackedPickManualFull(signature) {
   
  const _sigMatch = (p) =>
    p.signature === signature ||
    (typeof makeTrackedSignature === "function" && makeTrackedSignature(p) === signature);
  let pick = AppState.tracker.state.activePicks.find(_sigMatch);
  if (!pick) pick = AppState.tracker.state.archivedPicks.find(_sigMatch);
  if (!pick) return;
  const score = await promptManualSettleValue(pick, pick.resultStatus || "SETTLE");
  if (score === null) return;
  let _newClosing = null;
   
  const _clvHint =
    pick.closingLine !== null && pick.closingLine !== undefined ? String(pick.closingLine) : "";
   
  const closingLineInput = prompt(
    `Optional — Closing line for CLV tracking (leave blank to skip).\nPick line was: ${pick.openLine ?? pick.lineAtPick ?? pick.line}${pick.midLine != null && pick.midLine !== (pick.lineAtPick ?? pick.line) ? ` (main line ${pick.midLine} is used for CLV)` : ""}`,
    _clvHint,
  );
   
  if (closingLineInput !== null && closingLineInput.trim() !== "") {
    const _clText = closingLineInput.trim().replace(",", "."), _cl = /^[+-]?\d+(?:\.\d+)?$/.test(_clText) ? Number(_clText) : NaN;
    if (!Number.isFinite(_cl) || _cl <= 0 && String(pick.marketKey || "").toLowerCase() !== "handicap") {
      alert("The closing line must be a number, for example 5.5. Nothing was saved.");
      return;
    }
    {
      const _lp = ihPublishedLine(pick);
      const _s = String(pick.side || "").toLowerCase();
       
      _newClosing = { closingLine: _cl };
      if (Number.isFinite(_lp) && typeof computeClv === "function") _newClosing.clv = computeClv(_s, _lp, _cl);
    }
  }
   
  const rawResult = prompt(
    "Type 'W' for Win, 'L' for Loss, 'P' for Push, or 'PENDING' to revert a mistake:",
    pick.resultStatus || "",
  );
  if (rawResult === null) return;
  const result = rawResult.trim().toLowerCase();
  if (!result) return;
   
  const map = {
    w: "win",
    l: "loss",
    p: "push",
    win: "win",
    loss: "loss",
    push: "push",
    pending: "pending",
  };
  let finalStatus = map[result];
  if (!finalStatus) return alert("Invalid status.");
   
  {
    const _mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
    const _scoreStr = String(score || "").trim();
    const _hm = _scoreStr.match(/(-?\d+(?:\.\d+)?)\s*[-:]\s*(-?\d+(?:\.\d+)?)/);
     
    if (_hm && (_mk === "winner" || _mk === "handicap")) {
      const sHome = Number(_hm[1]), sAway = Number(_hm[2]);
      const _sideRaw = String(pick.side || "").toLowerCase();
      const _txt = String(pick.originalPredictionText || pick.predictionText || pick.pick || "").toUpperCase().trim();
      const _side = (_sideRaw === "home" || _sideRaw === "team_a" || (!_sideRaw && /^(TEAM\s*A|HOME)\b/.test(_txt))) ? "home"
        : (_sideRaw === "away" || _sideRaw === "team_b" || (!_sideRaw && /^(TEAM\s*B|AWAY)\b/.test(_txt))) ? "away" : "";
      const _line = Number(pick.line);
      let autoGrade = null;
      if (Number.isFinite(sHome) && Number.isFinite(sAway) && sHome === sAway) {
        alert("Winner and handicap include OT and the shootout: enter the FINAL score (it cannot be a tie).");
        return;
      }
      if (!_side) {
        autoGrade = null;
      }   else if (_mk === "winner" && Number.isFinite(sHome) && Number.isFinite(sAway)) {
        if (sHome > sAway) autoGrade = _side === "home" ? "win" : "loss";
        else autoGrade = _side === "away" ? "win" : "loss";
      }   else if (_mk === "handicap" && Number.isFinite(sHome) && Number.isFinite(sAway) && Number.isFinite(_line)) {
        const netCover = (sHome - sAway) + _line;
        if (Math.abs(netCover) < 1e-9) autoGrade = "push";
        else if (netCover > 0) autoGrade = _side === "home" ? "win" : "loss";
        else autoGrade = _side === "away" ? "win" : "loss";
      }
       
      /* PENDING opens the pick again, with a score too */
      if (autoGrade && finalStatus !== "pending") {
         
        if ((finalStatus === "win" || finalStatus === "loss") && autoGrade !== "push" && autoGrade !== finalStatus) {
          alert("Typed " + finalStatus.toUpperCase() + " contradicts score " + score + " (would be " + autoGrade.toUpperCase() + "). Settlement refused.");
          return;
        }
        finalStatus = autoGrade;
      }
    }   else if ((finalStatus === "win" || finalStatus === "loss") && _scoreStr) {
      const _act = typeof actualForMarket === "function" ? actualForMarket({ ...pick, actualScore: _scoreStr }) : NaN;
const _line = Number(ihStrictFinite(pick.lineAtPick) ? pick.lineAtPick : pick.line);
const _side = String(pick.side || "").toLowerCase();
if (Number.isFinite(_act) && Number.isFinite(_line) && (_side === "over" || _side === "under")) {
        let implied = "push";
         
        if (_act > _line) implied = _side === "over" ? "win" : "loss";
        else if (_act < _line) implied = _side === "under" ? "win" : "loss";
         
        if (implied !== finalStatus) {
          alert("Typed " + finalStatus.toUpperCase() + " contradicts score " + score + " vs line " + _line + " (would be " + implied.toUpperCase() + "). Settlement refused.");
          return;
        }
      }
    }
  }
  const _livePick = findTrackedPickBySignature(signature) || pick;
  const _taken = await applyManualSettlementToTrackedPick(signature, finalStatus, {
    actualScore: String(score || "").trim(), closing: _newClosing,
  });
  if (_taken === false) return; /* refused: nothing in the pick changes */
  _livePick.actualScore = score;
  if (_newClosing) Object.assign(_livePick, _newClosing);
}
 
async function applyManualSettlementToTrackedPick(signature, resultStatus, extras) {
  const normalizedStatus = String(resultStatus || "").toLowerCase();
  if (!signature || !["win", "loss", "push", "pending"].includes(normalizedStatus)) return false;
  const nowIso = new Date().toISOString();
  const extraScore = extras && extras.actualScore != null ? String(extras.actualScore).trim() : "";
   
  let touchedPick = typeof findTrackedPickBySignature === "function"
    ? findTrackedPickBySignature(signature)
    : null;
   
  const matchesSig = (p) => {
    if (!p) return false;
    if (touchedPick && p === touchedPick) return true;
    return collectTrackedPickKeys(p).includes(String(signature));
  };
   
  const active = (AppState.tracker.state.activePicks || []).filter((p) => {
     
    if (matchesSig(p)) {
      touchedPick = touchedPick || p;
      return false;
    }
    return true;
  });
   
  const archived = (AppState.tracker.state.archivedPicks || []).filter((p) => {
     
    if (matchesSig(p)) {
      touchedPick = touchedPick || p;
      return false;
    }
    return true;
  });
   
  if (!touchedPick) {
    alert("This pick is no longer in your list (deleted, perhaps on another phone). Nothing was saved.");
    trackerDebug("manual settle apply missed pick", { signature, result: normalizedStatus });
    return false;
  }
  /* looked at first: a refused settling changes nothing in the pick */
  if (normalizedStatus !== "pending") { const seen = ihValidateManualSettlementScore({ ...touchedPick, actualScore: extraScore || touchedPick.actualScore }, normalizedStatus, extraScore || touchedPick.actualScore); if (!seen.ok) { alert(seen.message); return false; } }
  if (extras && extras.closing && typeof extras.closing === "object") Object.assign(touchedPick, extras.closing);
  if (extraScore && /^(?:ft|team_a|team_b)$/i.test(String(touchedPick.marketKey || ""))) touchedPick.actualScoreBasis = "regulation";
  if (extraScore) {
    touchedPick.actualScore = extraScore;
    /* Design: a score typed by hand also goes into the saved game score, or the learner keeps counting the old one. */
    const _pair = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(extraScore), _pmk = String(touchedPick.marketKey || "").toLowerCase();
    if (_pair && touchedPick.gameScore) {
      const _a = Number(_pair[1]), _b = Number(_pair[2]);
      if (/^(?:ft|team_[ab])$/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, regA: _a, regB: _b };
      else if (/^(?:winner|handicap)$/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, a: _a, b: _b };
    }
  }
   
  if (
    (normalizedStatus === "win" || normalizedStatus === "loss") &&
    !String(touchedPick.actualScore || "").trim()
  ) {
     
    trackerDebug("manual settle refused — score missing", {
      signature,
      result: normalizedStatus,
      market: touchedPick.marketKey,
    });
    return false;
  }
   
  const updatedPick = ensureTrackedPickKeys({
    ...touchedPick,
    resultStatus: normalizedStatus,

    engineResultStatus: touchedPick.engineResultStatus || "pending",
    settledAt: normalizedStatus === "pending" ? null : nowIso,
    updatedAt: nowIso,
    settlementSource: normalizedStatus === "pending" ? null : "manual",
    manualSettlement: normalizedStatus !== "pending",
    manualSettledAt: normalizedStatus === "pending" ? null : nowIso,
    manualReopenedAt: normalizedStatus === "pending" ? nowIso : null,
    settledVersion:
      normalizedStatus === "pending" ? null : ENGINE_MODEL_VERSION,
...normalizedStatus === "pending" ? { actualScore: "", gameScore: null } : {}
});
active.unshift(updatedPick);
  AppState.tracker.state.activePicks = ihKeepActive(active);
  AppState.tracker.state.archivedPicks = archived.slice(0, TRACKER_ARCHIVED_LIMIT);
  AppState.tracker.state.updatedAt = nowIso;
  archiveExpiredTrackedPicks();
   
  const reconciled = reconcileTrackerBucketConflicts(
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks,
  );
  AppState.tracker.state.activePicks = reconciled.activePicks;
  AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
   
  rebuildTrackerStats();

  renderTrackedPicks();
   
  trackerDebug("manual settle applied", {
    league: touchedPick?.league || "",
    eventId: touchedPick?.eventId || "",
    market: touchedPick?.marketKey || "",
    result: normalizedStatus,
    line: touchedPick?.line,
    retentionHours: TRACKER_SETTLED_VISIBLE_MS / (60 * 60 * 1000),
    bucket: "active_until_10h_after_settlement",
  });
   
  try {
    clearTrackerFollowupRefresh();
     
    if (g_trackerSaveTimer) {
      clearTimeout(g_trackerSaveTimer);
      g_trackerSaveTimer = null;
    }
    g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
  } catch (_sv) {}
   
  flushTrackerSave()
    .then(() => renderTrackedPicks())
    .catch((err) => {
      console.error("[IH Engine] manual settle background sync failed", err);
       
      trackerDebug("manual settle background sync failed — retry scheduled", {
        result: normalizedStatus,
        error: String(err?.message || err),
      });
      try { scheduleTrackerSave(3000); } catch (_rs) {}
    });
  return true;
}
