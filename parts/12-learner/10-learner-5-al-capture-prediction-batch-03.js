/* PART of index.html. Inside installIHAutonomousLearner, piece 5 of 16. */
function ihALCompetitionScores(batch, competition) {
    const comps = Array.isArray(competition && competition.competitors) ? competition.competitors : [];
    const [ home, away ] = ihALSides(comps) || [];
if (!home || !away) return null;
    const n = v => { const raw = v && typeof v === "object" ? (v.value != null ? v.value : v.displayValue) : v; if (raw == null || typeof raw === "boolean" || String(raw).trim() === "") return NaN; const x = Number(raw); return Number.isFinite(x) && x >= 0 ? x : NaN; };
    const homeFinal = n(home.score), awayFinal = n(away.score);
    if (!Number.isFinite(homeFinal) || !Number.isFinite(awayFinal)) return null;
    const lh = (Array.isArray(home.linescores) ? home.linescores : []).map(n);
    const la = (Array.isArray(away.linescores) ? away.linescores : []).map(n);
    const p1Valid = Number.isFinite(lh[0]) && Number.isFinite(la[0]);
    const regulationValid = [0,1,2].every(i => Number.isFinite(lh[i]) && Number.isFinite(la[i]));
    const status = competition.status || {}, type = status.type || {};
    const statusText = [type.name, type.description, type.shortDetail, status.description].filter(Boolean).join(" ");
    const wentOT = /FINAL_(?:OT|SO)|OVERTIME|SHOOTOUT|PENALTY SHOOTOUT/i.test(statusText);
    const regHome = regulationValid ? lh[0] + lh[1] + lh[2] : (!wentOT ? homeFinal : NaN);
    const regAway = regulationValid ? la[0] + la[1] + la[2] : (!wentOT ? awayFinal : NaN);
    const roleA = ihALResolveTeamARole(batch, competition);
    const known = roleA === "home" || roleA === "away";
    const teamAIsHome = roleA === "home";
    const teamAReg = !known ? NaN : teamAIsHome ? regHome : regAway, teamBReg = !known ? NaN : teamAIsHome ? regAway : regHome;
    const officialWinner = home.winner === true ? "home" : away.winner === true ? "away" : (homeFinal > awayFinal ? "home" : awayFinal > homeFinal ? "away" : null);
    const rawFinalMargin = roleA === "home" ? homeFinal - awayFinal : roleA === "away" ? awayFinal - homeFinal : NaN;
    const finalTeamAMargin = Number.isFinite(rawFinalMargin) && rawFinalMargin !== 0
      ? rawFinalMargin
      : !known ? NaN
      : officialWinner === "home" ? (roleA === "home" ? 1 : -1)
      : officialWinner === "away" ? (roleA === "away" ? 1 : -1) : NaN;
    return {
      home: home, away: away, homeScore: homeFinal, awayScore: awayFinal, linesHome: lh, linesAway: la,
      roleA: roleA, teamAScore: teamAReg, teamBScore: teamBReg,
      teamAMargin: Number.isFinite(teamAReg) && Number.isFinite(teamBReg) ? teamAReg - teamBReg : NaN,
      finalTeamAMargin: finalTeamAMargin,
      fullTotal: Number.isFinite(regHome) && Number.isFinite(regAway) ? regHome + regAway : NaN,
      p1Total: p1Valid ? lh[0] + la[0] : NaN,
      p1TeamA: p1Valid && known ? (teamAIsHome ? lh[0] : la[0]) : NaN,
      officialWinner: officialWinner,
      regulationComplete: regulationValid
    };
  }
