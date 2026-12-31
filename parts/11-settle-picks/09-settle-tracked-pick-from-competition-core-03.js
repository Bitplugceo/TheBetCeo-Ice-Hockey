/* PART of index.html. */
      else if (predUp && awayNameUp && predUp === awayNameUp) predictedWinnerSide = "away";
       
      else if (String(pick.side || "").toLowerCase() === "away" && _teamASide) predictedWinnerSide = ihTeamAIsAway ? "home" : "away";
       
      else if (String(pick.side || "").toLowerCase() === "home" && _teamASide) predictedWinnerSide = ihTeamAIsAway ? "away" : "home";
       
      else {
        pick.actualScore = actualWinnerSide === "home" ? "Home" : "Away";
        pick.engineResultStatus = "pending";
        return "pending";
      }
    }
    const isWin = actualWinnerSide === predictedWinnerSide;
    pick.actualScore = actualWinnerSide === "home" ? "Home" : "Away";
    pick.engineResultStatus = isWin ? "win" : "loss";
    return isWin ? "win" : "loss";
  } else if (market === "handicap") {
    if (!completed || !_teamASide || !Number.isFinite(sHome) || !Number.isFinite(sAway) || !Number.isFinite(marketLine)) return "pending";
    let teamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome;
    if (teamAMargin === 0 && completed) {
      const officialSide = home.winner === true ? "home" : away.winner === true ? "away" : "";
      if (officialSide) teamAMargin = officialSide === _teamASide ? 1 : -1;
    }
    const coverMargin = teamAMargin + marketLine;

    const _hcRaw = String(pick.originalPredictionText || "").toUpperCase().trim();
    const pred = String(pick.predictionText || pick.pick || "").toUpperCase().trim();
    const _isA = (t) => /^(TEAM\s*A|HOME)\b/.test(t), _isB = (t) => /^(TEAM\s*B|AWAY)\b/.test(t);
    let choseTeamA = _isA(_hcRaw) || (!_isB(_hcRaw) && _isA(pred));
    let choseTeamB = _isB(_hcRaw) || (!_isA(_hcRaw) && _isB(pred));
    if (!choseTeamA && !choseTeamB && typeof ihScNameMatch === "function") {
      const _nm = String(pick.predictionText || pick.pick || "").replace(/\s*[+\-\u2212]\s*\d+(?:\.\d+)?\s*$/, "").trim();
      if (_nm) {
        const _mh = ihScNameMatch(_nm, home), _ma = ihScNameMatch(_nm, away);
        if (_mh !== _ma) { const _feedSide = _mh ? "home" : "away"; choseTeamA = _feedSide === _teamASide; choseTeamB = !choseTeamA; }
      }
    }
    if (!choseTeamA && !choseTeamB) {
      const _sd = String(pick.side || "").toLowerCase();
      if (_sd === "home") choseTeamA = true; else if (_sd === "away") choseTeamB = true;
    }
    if (choseTeamA === choseTeamB) return "pending";
    if (Math.abs(coverMargin) < 1e-9) { pick.actualScore = "Push (" + sHome + "-" + sAway + ")"; pick.engineResultStatus = "push"; return "push"; }
    const teamACovers = coverMargin > 0;
    const isWin = teamACovers === choseTeamA;
    /* Design: the stored text keeps the score first in brackets, the readers need it; TableView.score shows it as "3 - 1" */
    pick.actualScore = (teamACovers ? "Team A covers" : "Team B covers") + " (" + sHome + "-" + sAway + "; Team A margin " + teamAMargin + ", line " + marketLine + ")";
    pick.engineResultStatus = isWin ? "win" : "loss";
    return isWin ? "win" : "loss";
  }   else if (market === "team_a") {
    if (!_teamASide) return "pending";
    const _rg = ihRegulationGoals(competition);
    if (!_rg) return "pending";
    actual = isTeamAHome ? _rg.h : _rg.a;
    if (!Number.isFinite(actual)) return "pending";
  }   else if (market === "team_b") {
    if (!_teamASide) return "pending";
    const _rg = ihRegulationGoals(competition);
    if (!_rg) return "pending";
    actual = isTeamAHome ? _rg.a : _rg.h;
    if (!Number.isFinite(actual)) return "pending";
  } else if (market === "p1" || market === "q1") {
    if (getLeagueRegulationPeriods(pick.league) !== 3 || !Array.isArray(lsHome) || !Array.isArray(lsAway) || !lsHome.length || !lsAway.length) return "pending";
    const _p1Home = getVal(lsHome[0]), _p1Away = getVal(lsAway[0]);
    if (!Number.isFinite(_p1Home) || !Number.isFinite(_p1Away) || _p1Home < 0 || _p1Away < 0) return "pending";
    actual = _p1Home + _p1Away;
  } else if (market === "q1_team_a" || market === "q1_team_b") {
     
    if (getLeagueRegulationPeriods(pick.league) !== 3 || !_teamASide || !Array.isArray(lsHome) || !Array.isArray(lsAway) || lsHome.length < 1 || lsAway.length < 1) return "pending";
    const _q1Home = getVal(lsHome[0]), _q1Away = getVal(lsAway[0]);
    if (![ _q1Home, _q1Away ].every(Number.isFinite) || _q1Home < 0 || _q1Away < 0) return "pending";
    if (market === "q1_team_a") actual = isTeamAHome ? _q1Home : _q1Away;
    else actual = isTeamAHome ? _q1Away : _q1Home;
  }   else if (market === "hq" || market === "lq" || /^q[1-4]$/.test(market)) {
     
    if (allowPartialSettlement && !completed && /^q[1-3]$/.test(market)) {
       
      const _qi = Number(market.charAt(1)) - 1, _qh = getVal(lsHome[_qi]), _qa = getVal(lsAway[_qi]);
      if (!Number.isFinite(_qh) || !Number.isFinite(_qa) || _qh < 0 || _qa < 0 || _qh + _qa <= 0) return "pending";
      actual = _qh + _qa;
    } else {
      const _qt = ihPeriodTotalsFromLinescores(lsHome, lsAway, getVal);
      if (!_qt) return "pending";
      actual = /^q[1-4]$/.test(market) ? _qt[Number(market.charAt(1)) - 1] : market === "hq" ? Math.max.apply(null, _qt.slice(0, 3)) : Math.min.apply(null, _qt.slice(0, 3));
    }
  }   else {
    return "pending";
  }
  pick.actualScore = actual;
   
  if (String(pick.side).toLowerCase() === "no_play") {
    pick.engineResultStatus = "no_play_settled";
    return "no_play_settled";
  }
  let pickSide = String(pick.side != null ? pick.side : "").toLowerCase();
   
  if (pickSide.indexOf("over") < 0 && pickSide.indexOf("under") < 0) {
     
