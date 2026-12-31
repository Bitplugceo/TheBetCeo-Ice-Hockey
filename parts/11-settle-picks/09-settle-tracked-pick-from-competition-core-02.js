/* PART of index.html. */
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
       
