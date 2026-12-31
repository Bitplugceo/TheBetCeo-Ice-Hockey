/* PART of index.html. Inside installIHAutonomousLearner, piece 3 of 16. */
  function ihALLegacyActualValue(p, mk, roleA) {
    const direct = [p && p.actualValue, p && p.marketActual, p && p.settledActualValue, p && p.numericActual, p && p.actualMarketValue];
    for (const v of direct) { const n = ihALNum(v); if (n != null) return n; }
    if (["ft", "team_a", "team_b"].includes(mk) && p && p.gameScore) {
      const ra = ihALNum(p.gameScore.regA), rb = ihALNum(p.gameScore.regB);
      if (ra != null && rb != null) return mk === "ft" ? ra + rb : mk === "team_a" ? ra : rb;
    }
    if (["ft", "team_a", "team_b"].includes(mk) && p && p.actualScoreBasis === "final") return null;
    const raw = p && (p.actualScore != null ? p.actualScore : p.settlementScore != null ? p.settlementScore : p.finalScore);
    if (raw == null || raw === "") return null;
if ((mk === "hq" || mk === "lq") && /^\s*\d{1,3}\s*[-\u2013:]\s*\d{1,3}(?:\s*points?)?\s*$/i.test(String(raw))) return null;
if ([ "q1", "q2", "q3", "q4", "h2" ].includes(mk)) {
      const pr = String(raw).trim().match(/^(\d{1,3})\s*[-\u2013:]\s*(\d{1,3})$/);
      if (pr) return Number(pr[1]) + Number(pr[2]);
    }
    if (["hq", "lq", "q1", "q2", "q3", "q4"].includes(mk)) {
      const q = String(raw).match(/(?:^|\b)(\d{1,3})(?:\s*points?)?$/i);
      if (q) return ihALNum(q[1]);
      return null;
    }
    const n = ihALNum(raw);
    if (n != null && !["winner", "handicap"].includes(mk)) return n;
    const pair = String(raw).match(/^(\d{1,3})\s*[-–:]\s*(\d{1,3})$/);
    if (pair) {
      const first = Number(pair[1]), second = Number(pair[2]);
      if (mk === "ft") return first + second;
      if (mk === "h1" && p && (p.actualScoreIsHalf === true || p.period === "h1")) return first + second;
      if (mk === "team_a" || mk === "h1_team_a") return roleA === "away" ? second : roleA === "home" ? first : null;
      if (mk === "team_b" || mk === "h1_team_b") return roleA === "away" ? first : roleA === "home" ? second : null;
      if (mk === "winner" || mk === "handicap") {
        const homeMargin = first - second;
        return roleA === "home" ? homeMargin : roleA === "away" ? -homeMargin : null;
      }
    }
    if (mk === "winner" || mk === "handicap") {
      const m = String(raw).match(/team\s*a\s*margin\s*(-?\d+(?:\.\d+)?)/i);
return m ? Number(m[1]) : null;
}
    try {
      if (typeof actualForMarket === "function" && !["winner", "handicap"].includes(mk)) {
        const v = actualForMarket(Object.assign({}, p, { marketKey: mk, actualScore: raw }));
        if (Number.isFinite(v)) return Number(v);
      }
    } catch (_e) {}
    return null;
  }
  function ihALLegacyResult(p) {
    const raw = String(p && (p.resultStatus || p.engineResultStatus || p.result || p.outcome) || "").toLowerCase();
    if (["win", "won", "would_win", "correct"].includes(raw)) return "WIN";
    if (["loss", "lost", "would_lose", "incorrect"].includes(raw)) return "LOSS";
    if (["push", "tie", "void_push"].includes(raw)) return "PUSH";
    if (["void", "cancelled", "canceled", "cancel"].includes(raw)) return "VOID";
    return null;
  }
