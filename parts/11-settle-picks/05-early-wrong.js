/* PART of index.html. */
/* Design: a pick settled in a running game whose goal was taken back is open again. Two reads a minute apart must say so. */
function ihEarlyWrong(pick, competition) {
  if (!ihEarlySettled(pick) || pick.nowOff === true) return false;
  const D = window.Decided, key = "back|" + [pick.eventId, pick.marketKey, pick.line, ihTotalSide(pick)].join("|");
  let holds = null;
if (String(pick.settlementSource) === "api_line_live" || String(pick.settlementSource) === "api_period_live" && /^(?:h2|q4)$/.test(String(pick.marketKey).toLowerCase())) {
const c = ihCountNow(pick, competition);
    if (c) holds = D.grade(ihTotalSide(pick), pick.line, c.n, c.over) === String(pick.resultStatus).toLowerCase();
  } else if (isPeriodAutoSettleMarket(String(pick.marketKey || "").toLowerCase())) {
    const again = Object.assign({}, pick, { resultStatus: "pending" }), r = settleTrackedPickFromCompetition(again, competition, true);
    if (ihIsCommitSafeSettlementStatus(r)) holds = r === String(pick.resultStatus).toLowerCase();
  }
  if (holds === null) return false;
  if (holds) { D.forget(key); return false; }
  if (!D.sure(key, "wrong", 0)) return false;
  D.forget(key); D.forget([pick.eventId, pick.marketKey, pick.line, ihTotalSide(pick)].join("|"));
  const now = new Date().toISOString();
  trackerDebug("early result taken back: the score of the running game changed", { eventId: pick.eventId, market: pick.marketKey, was: pick.resultStatus });
  Object.assign(pick, { resultStatus: "pending", engineResultStatus: "pending", settledAt: null, settlementSource: null, manualReopenedAt: now, updatedAt: now });
  delete pick.actualScore; delete pick.soFar; delete pick.scoreOrientation;
  return true;
}
const IH_RECHECK_MS = 72 * 36e5, IH_RECHECK_GAP_MS = 12 * 36e5, IH_RECHECK_KEY = "IH_FINAL_AGAIN_V1";
const ihInRecheck = (at, now) => { const t = typeof at === "number" ? at : Date.parse(String(at || "")), n = now || Date.now(); return t > 0 && t <= n && n - t < IH_RECHECK_MS; };
/* settled by a final score inside the window, not by hand, not void, and not already corrected three times */
function ihFinalSettled(p, now) {
return !!p && !!p.eventId && p.manualSettlement !== true && /^api/.test(String(p.settlementSource || "").toLowerCase()) && !ihEarlySettled(p) && !p.voidReason && String(p.actualScore || "").toUpperCase() !== "VOID" && [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase()) && !(p.corrections >= 3) && ihInRecheck(p.settledAt || p.eventDate, now);
}
function ihFinalToCheck(picks, now) {
let asked = {};
try { asked = Object.assign({}, JSON.parse(localStorage.getItem(IH_RECHECK_KEY) || "{}")); } catch (_e) {}
const games = new Set, out = (picks || []).filter(p => {
if (!ihFinalSettled(p, now) || !isTrackerSupportedLeague(p.league)) return false;
const id = String(p.eventId), last = Math.max(Number(asked[id]) || 0, Date.parse(String(p.settledAt || "")) || 0);
if (!games.has(id)) {
if (games.size >= 12 || now - last < IH_RECHECK_GAP_MS) return false;
games.add(id);
}
return true;
});
if (!games.size) return out;
games.forEach(id => { asked[id] = now; });
Object.keys(asked).forEach(id => { if (!(now - asked[id] < IH_RECHECK_MS)) delete asked[id]; });
try { localStorage.setItem(IH_RECHECK_KEY, JSON.stringify(asked)); } catch (_e) {}
return out;
}
function ihEarlySettled(p) {
  return !!p && !!p.eventId && IH_EARLY_SOURCES.has(String(p.settlementSource || "").toLowerCase()) && ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase());
}
/* Design: true when the pick was looked at against the final; the pick then counts as settled by the final. */
function ihCheckWithFinal(pick, competition) {
  const _final = ihFinalSettled(pick);
if (!_final && !ihEarlySettled(pick) || !ihIsCompetitionFinalStatus(competition) || ihNotPlayedKind(competition.status)) return false;
const again = Object.assign({}, pick, { resultStatus: "pending" }), result = settleTrackedPickFromCompetition(again, competition, false);
  if (!ihIsCommitSafeSettlementStatus(result)) return false;
  const before = { result: pick.resultStatus, score: pick.actualScore }, now = (new Date).toISOString();
if (_final) {
if (before.result === result && String(before.score) === String(again.actualScore)) return false;
Object.assign(again, { correctedFrom: { resultStatus: before.result, actualScore: before.score, at: now }, corrections: (Number(pick.corrections) || 0) + 1 });
}
  Object.assign(pick, again, { resultStatus: result, settlementSource: "api", updatedAt: now });
  delete pick.soFar;
  if (before.result !== result || String(before.score) !== String(pick.actualScore)) {
    pick.settledAt = now;
    window.__ihEarlyCorrected = (window.__ihEarlyCorrected || 0) + (before.result !== result ? 1 : 0);
    trackerDebug("early result corrected by the final", { eventId: pick.eventId, market: pick.marketKey, was: before.result + " " + before.score, now: result + " " + pick.actualScore });
  }
  return true;
}
