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
     
