/* PART of index.html. */

 
 
 
function _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement = false) {
  if (!pick || !competition) return "pending";
  if (ihCompetitionNotPlayed(competition?.status)) return "pending";
   
  const completed = ihIsCompetitionFinalStatus(competition);
  const state = String(competition?.status?.type?.state || "");
  const status = String(competition?.status?.type?.name || "");
   
  const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
  const [ home, away ] = ihTwoSides(competitors);
if (!home || !away) return "pending";
   
  if (allowPartialSettlement && !completed) {
    if (["handicap"].includes(String(pick.marketKey || "").toLowerCase())) return "pending";
    const _curPeriod = Number(competition?.status?.period || 0);
     
    const _liveMeta = typeof isCompetitionLive === "function"
      ? isCompetitionLive(competition && competition.status)
      : { half: /INTERMISSION|END[ _]PERIOD|PAUSE/.test(String(status).toUpperCase()) };
     
    const _feedRegP = getLeagueRegulationPeriods(pick.league);
     
     
    if (!isPickPeriodComplete(
      pick.marketKey,
      _curPeriod,
      !!_liveMeta.half,
      false,
      _feedRegP,
      competition?.status?.displayClock,
      [status, competition?.status?.type?.description, competition?.status?.type?.shortDetail].filter(Boolean).join(" "),
    )) return "pending";
  }   else if (!allowPartialSettlement) {
    if (!completed && state !== "post" && status !== "STATUS_FINAL") return "pending";
  }
   
  const getVal = v => ihWholeScore(v);
  const sHome = getVal(home.score);
  const sAway = getVal(away.score);
  if (completed && (!Number.isFinite(sHome) || !Number.isFinite(sAway))) return "pending";
  let lsHome = home.linescores || [];
  let lsAway = away.linescores || [];
const market = String(pick.marketKey || "").trim().toLowerCase();
const marketLine = ihStrictFinite(pick.line) ? Number(pick.line) : NaN;
   
  if (
    isNaN(marketLine) &&
    !["winner", "htft", "player"].includes(market)
  )
    return "pending";
  let actual = 0;

  let _teamASide = "";
  const _teamAId = String(pick.homeId || pick.teamAId || "");
  const _feedHomeId = String(home && home.id != null ? home.id : "");
  const _feedAwayId = String(away && away.id != null ? away.id : "");
   
  if (_teamAId && _feedHomeId && _teamAId === _feedHomeId) _teamASide = "home";
   
  else if (_teamAId && _feedAwayId && _teamAId === _feedAwayId) _teamASide = "away";
   
  else if (typeof ihScNameMatch === "function") {
    const _aNames = [pick.homeTeam, pick.teamAName, pick.teamA].filter(Boolean);
    const _bNames = [pick.awayTeam, pick.teamBName, pick.teamB].filter(Boolean);
    const _match = (names, comp) => names.some((name) => ihScNameMatch(name, comp));
    const _aHome = _match(_aNames, home), _aAway = _match(_aNames, away);
    const _bHome = _match(_bNames, home), _bAway = _match(_bNames, away);
     
    if (_aHome !== _aAway && _bHome !== _bAway) {
      if (_aHome && _bAway) _teamASide = "home";
      else if (_aAway && _bHome) _teamASide = "away";
    } else if (_aHome !== _aAway && !_bHome && !_bAway) {
      _teamASide = _aHome ? "home" : "away";
    } else if (!_aHome && !_aAway && _bHome !== _bAway) {
      _teamASide = _bHome ? "away" : "home";
    }
  }
  const isTeamAHome = _teamASide === "home";
  const ihTeamAIsAway = _teamASide === "away";
   
   
  try {
     
    if (completed && Number.isFinite(sHome) && Number.isFinite(sAway)) {
       
      if (isTeamAHome || ihTeamAIsAway) {
         
        const _rgS = ihRegulationGoals(competition);
        pick.gameScore = isTeamAHome
          ? { a: sHome, b: sAway, regA: _rgS ? _rgS.h : null, regB: _rgS ? _rgS.a : null }
          : { a: sAway, b: sHome, regA: _rgS ? _rgS.a : null, regB: _rgS ? _rgS.h : null };
      }
    }
  } catch (_gs) {}
   
  if (market === "ft") {
    const _rg = ihRegulationGoals(competition);
    if (!_rg) return "pending";
    actual = _rg.h + _rg.a;
  }   else if (market === "winner") {
     
    const _tieWinner = sHome === sAway ? (home.winner === true ? "home" : away.winner === true ? "away" : null) : null;
    if (sHome === sAway && !_tieWinner) {
      pick.actualScore = "Tie";
      pick.engineResultStatus = "push";
      return "push";
    }
    const actualWinnerSide = _tieWinner || (sHome > sAway ? "home" : "away");
    const predTxt = String(pick.predictionText || "").trim();
     
    const pickedHomeAtCreation =
      predTxt && pick.homeTeam && predTxt === String(pick.homeTeam).trim();
     
    const pickedAwayAtCreation =
      predTxt && pick.awayTeam && predTxt === String(pick.awayTeam).trim();
     
    const predictedTeamId = pickedHomeAtCreation
      ? pick.homeId
      : pickedAwayAtCreation
        ? pick.awayId
        : null;
    let predictedWinnerSide;
     
    if (predictedTeamId && String(predictedTeamId) === String(home.id))
      predictedWinnerSide = "home";
     
    else if (predictedTeamId && String(predictedTeamId) === String(away.id))
      predictedWinnerSide = "away";
     
    else {
      const predUp = predTxt.toUpperCase();
       
      const homeNameUp = String(home.team?.displayName || pick.homeTeam || "")
        .trim()
        .toUpperCase();
       
      const awayNameUp = String(away.team?.displayName || pick.awayTeam || "")
        .trim()
        .toUpperCase();
       
      if (predUp && homeNameUp && predUp === homeNameUp) predictedWinnerSide = "home";
       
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
     
    const fromText =
      typeof getPickSideFromText === "function"
        ? getPickSideFromText(pick.predictionText || pick.pick || "")
        : "";
    if (fromText) pickSide = String(fromText).toLowerCase();
  }
   
  if (!Number.isFinite(actual) || !Number.isFinite(marketLine)) {
    pick.engineResultStatus = "pending";
    return "pending";
  }
const said = /^(?:lean\s+)?(over|under)(?:\s*[+-]?\d+(?:\.\d+)?)?$/.exec(pickSide.trim());
const isOver = !!said && said[1] === "over";
const isUnder = !!said && said[1] === "under";
   
  if (!isOver && !isUnder) { pick.engineResultStatus = "invalid_side"; return "invalid_side"; }
  let engineGrade = "push";
   
  if (actual > marketLine) engineGrade = isOver ? "win" : "loss";
  else if (actual < marketLine) engineGrade = isUnder ? "win" : "loss";
  pick.engineResultStatus = engineGrade;
   
  return engineGrade;
}

 
 
/* Design: A result is asked for only when the game can be over, and not again within four minutes. */
const IH_GAME_CAN_END_MS = 75 * 60000, IH_RESULT_ASK_GAP_MS = 4 * 60000;
const g_ihResultAskedAt = new Map();
function ihTrackerResultDue(p, now) {
  const ts = safeParseDate(p && p.eventDate);
  return !!ts && now - ts >= IH_GAME_CAN_END_MS && now - (g_ihResultAskedAt.get(String(p.eventId)) || 0) >= IH_RESULT_ASK_GAP_MS;
}
