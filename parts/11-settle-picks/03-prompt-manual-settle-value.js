/* PART of index.html. */
 
 
function isTrackerSupportedLeague(league) {
   
  const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  return typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(k) : false;
}

 
 
function isWinnerMarketKey(mk) {
  return String(mk || "").toLowerCase() === "winner";
}

 
 
function manualSettlePlaceholder(pick) {
  const mk = String(pick && pick.marketKey || "").toLowerCase();
  if (isWinnerMarketKey(mk)) return "HOME/AWAY";
  if (mk === "team_a" || mk === "team_b") return "3 (regulation goals)";
  if (mk === "p1" || mk === "q1") return "1-0 (1st period)";
  if (mk === "handicap") return "3-2 (final incl. OT)";
  return "3-2 (regulation, 60 min)";
}
 
function manualSettleMarketLabel(pick) {
   
  const name = String((pick && pick.marketName) || (pick && pick.marketKey) || "Pick")
    .split("<")[0]
    .trim();
  const pred = String((pick && pick.predictionText) || "").trim();
  return pred ? name + " · " + pred : name;
}
 

 
 

 
function combineManualTeamScores(rawA, rawB) {
  const a = String(rawA == null ? "" : rawA).trim(), b = String(rawB == null ? "" : rawB).trim();
  if (!a && !b) return "";
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
  const na = Number(a), nb = Number(b);
  if (!Number.isSafeInteger(na) || !Number.isSafeInteger(nb) || na < 0 || nb < 0) return null;
  return na + " - " + nb;
}

 
 
 
function normalizeManualSettleValue(pick, raw) {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return "";
  if (/^\d+\s*[-–:]\s*\d+$/.test(s)) {
    const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
    const a = Number(m[1]), b = Number(m[2]);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) return null;
    return a + " - " + b;
  }
   
if (isWinnerMarketKey(pick && (pick.marketKey || pick.snapshot?.marketKey))) {
const u = s.toUpperCase().replace(/\s+/g, "");
    if (u === "H" || u === "HOME") return "HOME";
    if (u === "A" || u === "AWAY") return "AWAY";
    return null;
  }
  return null;
}
 
 
function ihSetManualSettlementViewportLock(locked) {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const savedAttr = "data-ih-settle-viewport-original";
  if (locked) {
    if (!meta.hasAttribute(savedAttr)) meta.setAttribute(savedAttr, meta.getAttribute("content") || "width=device-width, initial-scale=1, viewport-fit=cover");
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover");
  } else if (meta.hasAttribute(savedAttr)) {
    const originalContent = meta.getAttribute(savedAttr);
    meta.setAttribute("content", originalContent || "width=device-width, initial-scale=1, viewport-fit=cover");
    meta.removeAttribute(savedAttr);
  }
}

function promptManualSettleValue(pick, status) {
   
  return new Promise((resolve) => {
    const overlay = document.getElementById("manualSettleOverlay");
    const titleEl = document.getElementById("manualSettleTitle");
    const matchEl = document.getElementById("manualSettleMatch");
    const marketEl = document.getElementById("manualSettleMarket");
    const inputEl = document.getElementById("manualSettleInput");
    const okBtn = document.getElementById("manualSettleOkBtn");
    const cancelBtn = document.getElementById("manualSettleCancelBtn");
     
    if (!overlay || !inputEl) {
      resolve(null);
      return;
    }
    const home = pick.homeTeam && pick.homeTeam !== "—" && pick.homeTeam !== "NaN" ? pick.homeTeam : "A";
    const away = pick.awayTeam && pick.awayTeam !== "—" && pick.awayTeam !== "NaN" ? pick.awayTeam : "B";
    const winner = isWinnerMarketKey(pick.marketKey || pick.snapshot?.marketKey);
   
  if (titleEl)
       
      titleEl.textContent = winner
        ? String(status || "SETTLE").toUpperCase() + " — Enter winner"
        : String(status || "SETTLE").toUpperCase() + (/^(?:ft|team_a|team_b)$/i.test(String(pick.marketKey || "")) ? " — Regulation score (60 min)" : /^p1$/i.test(String(pick.marketKey || "")) ? " — First-period score" : " — Enter final score");
    if (matchEl) matchEl.textContent = home + " vs " + away;
    if (marketEl) marketEl.textContent = manualSettleMarketLabel(pick);
    inputEl.value = "";
    inputEl.removeAttribute("aria-invalid");
    inputEl.style.removeProperty("border-color");
    inputEl.placeholder = manualSettlePlaceholder(pick);
    const inA = document.getElementById("manualSettleInputA");
    const inB = document.getElementById("manualSettleInputB");
    const labA = document.getElementById("manualSettleLabelA");
    const labB = document.getElementById("manualSettleLabelB");
     
    if (labA) labA.textContent = home;
    if (labB) labB.textContent = away;
    if (inA) { inA.value = ""; inA.style.removeProperty("border-color"); inA.removeAttribute("aria-invalid"); }
    if (inB) { inB.value = ""; inB.style.removeProperty("border-color"); inB.removeAttribute("aria-invalid"); }
    [inputEl, inA, inB].filter(Boolean).forEach((field) => {
      field.style.setProperty("font-size", "16px", "important");
      field.style.setProperty("-webkit-text-size-adjust", "100%");
      field.style.setProperty("text-size-adjust", "100%");
      field.style.setProperty("transform", "none");
    });
    ihSetManualSettlementViewportLock(true);
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
     
     
    const cleanup = function () {
      try { if (document.activeElement && overlay.contains(document.activeElement)) document.activeElement.blur(); } catch (_e) {}
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
      ihSetManualSettlementViewportLock(false);
      okBtn && okBtn.removeEventListener("click", onOk);
      cancelBtn && cancelBtn.removeEventListener("click", onCancel);
      overlay.removeEventListener("click", onBackdrop);
      inputEl.removeEventListener("keydown", onKey);
      ["manualSettleInputA", "manualSettleInputB"].forEach((id) => { const el = document.getElementById(id); el && el.removeEventListener("keydown", onKey); });
    };
     
    const onCancel = function () {
      cleanup();
      resolve(null);
    };
     
    const onOk = function () {
      const _inA = document.getElementById("manualSettleInputA");
      const _inB = document.getElementById("manualSettleInputB");
      let teams = combineManualTeamScores(_inA && _inA.value, _inB && _inB.value);
      const _mk = String(pick.marketKey || "").toLowerCase();
       
      if (teams === null) {
        if (_inA) _inA.setAttribute("aria-invalid", "true");
        if (_inB) _inB.setAttribute("aria-invalid", "true");
        if (titleEl) titleEl.textContent = "Enter a whole number for both teams";
        return;
}
if (teams && (_mk === "hq" || _mk === "lq")) {
if (!String(inputEl.value || "").trim()) {
if (titleEl) titleEl.textContent = "Enter the one number of that quarter below, not both team scores";
return;
}
teams = "";
      }
       
      if (teams) {
        cleanup();
        resolve(teams);
        return;
      }
      const norm = normalizeManualSettleValue(pick, inputEl.value);
       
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
  const isPairScoreMarket = /^(?:ft|p1|q1|h1|team_a|team_b|h1_team_a|h1_team_b|winner)$/.test(mk);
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
