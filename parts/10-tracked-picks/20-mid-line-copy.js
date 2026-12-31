/* PART of index.html. */
 
function ihSameBetSlot(p) {
  if (!p || !p.eventId || /^manual/i.test(String(p.eventId))) return "";
  return [String(p.eventId), String(p.marketKey || ""), String(p.side || "").toLowerCase(), trackedLineSegment(p)].join("|");
}
function ihSameBetDedupe(list) {
  const first = new Map(), t = (p) => Date.parse(p && p.createdAt) || Number(p && p.createdAt) || Infinity, open = (p) => (isTrackedPickSettled(p) ? 0 : 1);
  /* the copy that knows the result, then the oldest one; a copy without a date comes last */
  (list || []).forEach((p) => { const k = ihSameBetSlot(p); if (!k) return; const o = first.get(k); if (!o || open(p) < open(o) || (open(p) === open(o) && t(p) < t(o))) first.set(k, p); });
  return (list || []).filter((p) => { const k = ihSameBetSlot(p); return !k || first.get(k) === p; });
}
/* Design: Open picks stored before the owner's order of 22 Dec 2026 stand one step beside the middle line. They go back to it with the chance and the edge they had
   there, and the strongest pick of that run gets the lock again. The old copy is taken out everywhere, so no phone brings it back. A pick whose game has started
   stays as it was played: the record is never rewritten. */
const g_ihMidFix = { auto: 0, own: 0, twice: 0, out: 0 };
function ihMidLineCopy(p, now) {
  if (!p || !ihOffMidLine(p.line, p.midLine) || isTrackedPickSettled(p) || !(ihScheduledFixtureStartMs(p) > now)) return null;
  const up = String(p.side || "").toUpperCase(), over = up === "OVER"; if (!over && up !== "UNDER") return null;
  const mid = Number(p.midLine), line = ihHalfLine(mid, up), text = (over ? "Over " : "Under ") + line, win = ihStrictFinite(p.midWinProbability) ? Number(p.midWinProbability) : null;
  const G = (window.iceHockeyModel && window.iceHockeyModel.config && window.iceHockeyModel.config.GRADE_TOTAL) || { A: 0.65, B: 0.58 }, grade = win == null ? "" : win >= G.A ? "A" : win >= G.B ? "B" : "C";
  const proj = ihStrictFinite(p.projection) ? Number(p.projection) : ihStrictFinite(p.proj) ? Number(p.proj) : null, edge = proj == null ? (ihStrictFinite(p.midEdge) ? Number(p.midEdge) + Math.abs(line - mid) : null) : over ? proj - line : line - proj;
  const next = { ...p, line, lineAtPick: line, displayLineUsed: line, pick: text, displayPick: text, predictionText: text, winProbability: win, pushProbability: 0, edge, isLock: false,
    confidence: grade, confidenceGrade: grade, confidenceDisplay: grade, originalConfidenceGrade: grade,
    whyPick: text + (win == null ? "" : ": model " + (win * 100).toFixed(1) + "%") + (proj == null ? "" : ", expected " + proj.toFixed(2) + " goals") + ".",
    lineCorrected: { from: Number(p.line), win: p.winProbability, grade: p.confidenceGrade } };
  ["signature", "pickId", "edgePct", "winProbabilityRaw", "lossProbability", "simWinProbability", "fullMarketSimulation", "meetingsForm", "lastFive", "formWindowDiagnostics", "sportyBook", "lockOld", "lockNew", "lockRule", "lockWhy",
    "bufferSteps", "bufferSpecifier", "bufferVersion", "openLine", "nowOff", "nowLine", "movedAt", "reach"].concat(line === mid ? ["midLine", "midPick", "midEdge", "midWinProbability"] : []).forEach((k) => delete next[k]);
  return ensureTrackedPickKeys(next);
}
function ihMidLineOnly(active, archived) {
  const now = Date.now(), list = Array.isArray(active) ? active : [], fixed = new Map();
  list.forEach((p) => { const n = ihMidLineCopy(p, now); if (n) fixed.set(p, n); });
  if (!fixed.size) return list;
  const place = (p) => { const s = ihSameBetSlot(p); return s && (p.auto === true ? "auto|" : "") + s; };
  const taken = new Set(list.filter((p) => !fixed.has(p)).concat(archived || []).map(place).filter(Boolean)), out = [], runs = new Map(), run = (p) => [p.auto === true, p.eventId, p.createdAt].join("|");
  list.forEach((p) => {
    const n = fixed.get(p); if (!n) { out.push(p); return; }
    const keys = collectTrackedPickKeys(p), slot = place(n); lockDeletedPickKeys(keys); ihTk3QueueDelete(p, keys); runs.set(run(p), null);
    if (slot && taken.has(slot)) { g_ihMidFix.twice++; return; }
    taken.add(slot); g_ihMidFix[p.auto === true ? "auto" : "own"]++; out.push(n);
  });
  const rank = (p) => getConfidenceRank(p.confidence) * 100 + (Number(p.winProbability) || 0);
  out.forEach((p) => { const r = run(p); if (runs.has(r) && !isTrackedPickSettled(p) && (!runs.get(r) || rank(p) > rank(runs.get(r)))) runs.set(r, p); });
  out.forEach((p) => { const r = run(p); if (runs.has(r)) p.isLock = runs.get(r) === p; });
  scheduleTrackerSave();
  return out;
}
/* The background run has the game's inputs in hand: a corrected pick of its own that the rules would have stopped at the middle line goes out. */
function ihMidLineCheck(eventId) {
  let n = 0; if (!engineRule.hard()) return n;
  loadTrackedPicks().slice().forEach((p) => {
    if (!p || p.auto !== true || !p.lineCorrected || String(p.eventId) !== String(eventId) || isTrackedPickSettled(p)) return;
    if (window.ihLast5.check(p.marketKey, p.line, p.side)) { applyTrackedPickDeletion(p.signature); g_ihMidFix.out++; n++; }
  });
  return n;
}
function getPickStateWeight(status) {
  const s = String(status || "pending").toLowerCase();
  return s === "win" || s === "loss" || s === "push" ? 1 : 0;
}
