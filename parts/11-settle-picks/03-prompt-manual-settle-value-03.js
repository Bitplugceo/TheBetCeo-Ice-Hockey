/* PART of index.html. */
      if (norm === null) {
        inputEl.setAttribute("aria-invalid", "true");
        inputEl.placeholder = "HOME/AWAY";
        if (titleEl) titleEl.textContent = "\u201c" + inputEl.value.trim() + "\u201d cannot be used. Enter " + manualSettlePlaceholder(pick);
        return;
      }
      cleanup();
      resolve(norm);
    };
     
    const onBackdrop = function (e) {
      if (e.target === overlay) onCancel();
    };
     
    const onKey = function (e) {
      if (e.key === "Enter") onOk();
      if (e.key === "Escape") onCancel();
    };
    okBtn && okBtn.addEventListener("click", onOk);
    cancelBtn && cancelBtn.addEventListener("click", onCancel);
    overlay.addEventListener("click", onBackdrop);
    inputEl.addEventListener("keydown", onKey);
    ["manualSettleInputA", "manualSettleInputB"].forEach((id) => { const el = document.getElementById(id); el && el.addEventListener("keydown", onKey); });
  });
}
 

function ihValidateManualSettlementScore(pick, status, score) {
  const finalStatus = String(status || "").toLowerCase();
  if (!["win", "loss"].includes(finalStatus)) return { ok: true };
  const mk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
  const scoreText = String(score == null ? "" : score).trim();
   
  const isSingleScoreMarket = /^(?:q[2-4]|hq|lq|q1_team_[ab])$/.test(mk);
  const isPairScoreMarket = /^(?:ft|p1|q1|h1|team_a|team_b|h1_team_a|h1_team_b|winner|handicap)$/.test(mk);
  const isWinnerAlias = mk === "winner" && /^(?:home|away|h|a)$/i.test(scoreText);
  if (isSingleScoreMarket && (!/^\d+$/.test(scoreText) || !Number.isSafeInteger(Number(scoreText)))) return { ok: false, message: "Enter one non-negative whole-number score for this period market." };
  if (isPairScoreMarket && !/^\d+\s*[-–:]\s*\d+$/.test(scoreText) && !isWinnerAlias) return { ok: false, message: "Enter two non-negative whole-number scores separated by a hyphen, or HOME/AWAY for a winner market." };
  if (mk === "winner" && isWinnerAlias) {
     
    const enteredSide = /^(?:home|h)$/i.test(scoreText) ? "home" : "away";
    const selectedSide = String(pick && pick.side || "").toLowerCase();
    if (["home", "away"].includes(selectedSide)) {
      const implied = enteredSide === selectedSide ? "win" : "loss";
      if (implied !== finalStatus) return { ok: false, message: `Entered ${finalStatus.toUpperCase()} contradicts winner selection ${scoreText}.` };
    }
    return { ok: true };
  }
  const pair = scoreText.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
  if (pair && (!Number.isSafeInteger(Number(pair[1])) || !Number.isSafeInteger(Number(pair[2])))) return { ok: false, message: "Entered scores must be non-negative safe integers." };
   
  if (mk === "winner" && pair) {
    const h = Number(pair[1]), a = Number(pair[2]);
    const side = String(pick.side || "").toLowerCase();
    if (!Number.isFinite(h) || !Number.isFinite(a) || !["home", "away"].includes(side)) return { ok: true };
    const implied = h === a ? "push" : ((h > a) === (side === "home") ? "win" : "loss");
    if (implied !== finalStatus) return { ok: false, message: `Entered ${finalStatus.toUpperCase()} contradicts score ${scoreText}; score implies ${implied.toUpperCase()}.` };
    return { ok: true };
  }
  /* Batch 1: manual handicap validated before learner — final score
     incl. OT cannot tie, and typed result must match score + line. */
  if (mk === "handicap" && pair) {
    const h = Number(pair[1]), a = Number(pair[2]);
    if (h === a) return { ok: false, message: "Handicap includes OT and the shootout: enter the FINAL score (it cannot be a tie)." };
    const side0 = String(pick.side || "").toLowerCase();
    const line0 = ihStrictFinite(pick && pick.lineAtPick) ? Number(pick.lineAtPick) : ihStrictFinite(pick && pick.line) ? Number(pick.line) : NaN;
    if (!Number.isFinite(line0)) return { ok: false, message: "The stored handicap line is missing; the settlement cannot be verified." };
    if (["team_a", "home", "team_b", "away"].includes(side0)) {
      const net = (h - a) + line0;
      const implied = Math.abs(net) < 1e-9 ? "push" : (net > 0) === (side0 === "team_a" || side0 === "home") ? "win" : "loss";
      if (implied !== finalStatus) return { ok: false, message: `Entered ${finalStatus.toUpperCase()} contradicts score ${scoreText} with handicap ${line0}; score implies ${implied.toUpperCase()}.` };
    }
    return { ok: true };
  }
  const actual = typeof actualForMarket === "function" ? actualForMarket({ ...pick, actualScore: scoreText }) : NaN;
  const line = ihStrictFinite(pick && pick.lineAtPick) ? Number(pick.lineAtPick) : ihStrictFinite(pick && pick.line) ? Number(pick.line) : NaN;
  const side = String(pick && pick.side || "").toLowerCase();
  if (Number.isFinite(actual) && !Number.isFinite(line) && ["over", "under"].includes(side)) return { ok: false, message: "The stored line is missing; the settlement cannot be verified." };
   
  if (Number.isFinite(actual) && Number.isFinite(line) && ["over", "under"].includes(side)) {
    let implied = "push";
     
    if (actual > line) implied = side === "over" ? "win" : "loss";
    else if (actual < line) implied = side === "under" ? "win" : "loss";
    if (implied !== finalStatus) return { ok: false, message: `Entered ${finalStatus.toUpperCase()} contradicts score ${scoreText} vs line ${line}; score implies ${implied.toUpperCase()}.` };
  }
  return { ok: true };
}
