/* PART of index.html. Inside installIHAutonomousLearner, piece 6 of 16. */
  function ihALActualForMarket(m, scores, competition) {
    const mk = String(m && m.marketKey || "").toLowerCase();
    if (!scores) return null;
    if (mk === "ft") return Number.isFinite(scores.fullTotal) ? scores.fullTotal : null;
    if (mk === "p1" || mk === "q1") return Number.isFinite(scores.p1Total) ? scores.p1Total : null;
    if (["team_a", "team_b", "handicap", "winner"].includes(mk) && scores.roleA === "unknown") return null;
    if (mk === "team_a") return Number.isFinite(scores.teamAScore) ? scores.teamAScore : null;
    if (mk === "team_b") return Number.isFinite(scores.teamBScore) ? scores.teamBScore : null;
    if (mk === "winner") {
      if (scores.officialWinner === "home") return scores.roleA === "home" ? 1 : -1;
      if (scores.officialWinner === "away") return scores.roleA === "away" ? 1 : -1;
      return null;
    }
    if (mk === "handicap") return Number.isFinite(scores.finalTeamAMargin) ? scores.finalTeamAMargin : null;
    return null;
  }
  function ihALScoreResult(m, actualValue) {
    const side = String(m && m.side || "").toUpperCase();
    const line = ihALNum(m && m.line);
    if (actualValue == null || !Number.isFinite(Number(actualValue))) return null;
    if (side === "OVER" || side === "UNDER") {
      if (line == null) return null;
      if (Math.abs(Number(actualValue) - line) < 1e-9) return "PUSH";
      const overWins = Number(actualValue) > line;
      return ((side === "OVER") === overWins) ? "WIN" : "LOSS";
    }
    if (side === "TEAM_A" || side === "TEAM_B") {
      const mk = String(m.marketKey || "").toLowerCase();
      if (mk === "winner" || mk === "handicap") {
         if (mk === "handicap" && line == null) return null;
         
        const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);
        if (Math.abs(judgedMargin) < 1e-9) return "PUSH";
        const aWins = judgedMargin > 0;
        return ((side === "TEAM_A") === aWins) ? "WIN" : "LOSS";
      }
    }
    return null;
  }
   
  function ihALEarlyActual(m, batch, competition, final) {
    try {
      const mk = String(m && m.marketKey || "").toLowerCase();
      if (mk !== "p1" && mk !== "q1") return null;
      const status = competition.status || {}, period = Number(status.period || 0);
      const text = [status.type && status.type.name, status.type && status.type.description, status.type && status.type.shortDetail].filter(Boolean).join(" ");
      const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(batch.league || "") : 3;
      if (!isPickPeriodComplete(mk, period, false, !!final, regP, status.displayClock, text)) return null;
      if (!final && !ihEarlySure(batch.eventId, mk, competition)) return null;
      const [ home, away ] = ihALSides(competition.competitors) || [];
if (!home || !away) return null;
const n = v => { const raw = v && typeof v === "object" ? (v.value != null ? v.value : v.displayValue) : v; if (raw == null || typeof raw === "boolean" || String(raw).trim() === "") return NaN; const x = Number(raw); return Number.isFinite(x) && x >= 0 ? x : NaN; };
      const h = n((home.linescores || [])[0]), a = n((away.linescores || [])[0]);
      return Number.isFinite(h) && Number.isFinite(a) ? h + a : null;
    } catch (_e) { return null; }
  }
const ihALRecheckable = m => !!m && m.forecastErrorFinalVerified === true && !!m.result && m.manualSettlement !== true && m.settlementSource !== "manual" && !/manually/i.test(String(m.settlementNote || "")) && !(m.corrections >= 3) && ihInRecheck(m.settledAt);
window.ihALRecheckable = ihALRecheckable;
