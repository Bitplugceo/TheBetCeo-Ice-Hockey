/* PART of index.html. */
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
 
