/* PART of index.html. */
function ihPeriodScorelineForPick(pick, competition, allowPartialSettlement = false) {
  if (ihPeriodMarketKey(pick && pick.marketKey) || /^q1_team_[ab]$/.test(String(pick && pick.marketKey || "").toLowerCase())) return null;  
  const comps = (competition && competition.competitors) || [];
  const [ home, away ] = ihTwoSides(comps);
  if (!home || !away) return null;
   
const val = v => ihWholeScore(v);
  const per = "ft";
  let h = NaN, a = NaN;
  const fh = val(home.score), fa = val(away.score);
  const mkS = String(pick && pick.marketKey || "").toLowerCase();
  const regMarket = mkS === "ft" || mkS === "team_a" || mkS === "team_b";
  if (regMarket) { const _rg = ihRegulationGoals(competition); h = _rg ? _rg.h : NaN; a = _rg ? _rg.a : NaN; }
  else { h = fh; a = fa; }
  if (!Number.isFinite(h) || !Number.isFinite(a)) return null;

  let aIsHome = null, orientation = "unresolved";
  const hid = String(pick.homeId || pick.teamAId || "");
   
  if (hid && String(home.id ?? "") === hid) { aIsHome = true; orientation = "id"; }
   
  else if (hid && String(away.id ?? "") === hid) { aIsHome = false; orientation = "id"; }
   
  else {
    const teamAName = String(pick.homeTeam || pick.teamAName || pick.teamA || "").trim();
    const teamBName = String(pick.awayTeam || pick.teamBName || pick.teamB || "").trim();
    const aHome = !!teamAName && ihScNameMatch(teamAName, home), aAway = !!teamAName && ihScNameMatch(teamAName, away);
    const bHome = !!teamBName && ihScNameMatch(teamBName, home), bAway = !!teamBName && ihScNameMatch(teamBName, away);
    const direct = aHome && bAway && !aAway && !bHome;
    const reversed = aAway && bHome && !aHome && !bAway;
    if (direct !== reversed) { aIsHome = direct; orientation = "name"; }
    else if (!teamBName && !!teamAName && (aHome !== aAway)) { aIsHome = aHome; orientation = "name"; }
    else if (!teamAName && !!teamBName && (bHome !== bAway)) { aIsHome = bAway; orientation = "name"; }
  }
  if (aIsHome === null) return null;
  const ta = aIsHome ? h : a, tb = aIsHome ? a : h;
  const fA = aIsHome ? fh : fa, fB = aIsHome ? fa : fh;
  const finalText = Number.isFinite(fA) && Number.isFinite(fB) && (fA !== ta || fB !== tb) ? Math.round(fA) + " - " + Math.round(fB) : null;
  return { a: ta, b: tb, period: per, orientation, text: ta + " - " + tb, regulation: regMarket, finalText: finalText };
}
 
/* a text that says "it is over" and nothing else: Final, Ended, Final/OT, Finished after overtime */
function ihFinalWord(v) {
return /^(?:final|finished|completed?|ended)(?:[^a-z0-9]*(?:after |in )?(?:\d*\s*ot|aot|overtime)[^a-z0-9]*)?$/i.test(String(v || "").trim());
}
function ihIsCompetitionFinalStatus(competition) {
  if (!competition || typeof competition !== "object") return false;
  var status = competition.status || {}, isStatusObject = status && typeof status === "object";
  var type = isStatusObject && status.type && typeof status.type === "object" ? status.type : {};
  if (typeof ihCompetitionNotPlayed === "function" && ihCompetitionNotPlayed(status)) return false;
  if (competition.completed === true || (isStatusObject && status.completed === true) || type.completed === true) return true;
  var statusText = typeof status === "string" ? status : "";
  var state = String(type.state || (isStatusObject ? status.state : "") || statusText).trim().toLowerCase();
  var name = String(type.name || (isStatusObject ? status.name : "") || statusText).trim().toLowerCase();
  
  if (["post", "final", "finished", "complete", "completed", "ended", "status_final"].includes(state)) return true;
  if (["status_final", "final", "finished", "completed", "complete", "ended"].includes(name)) return true;
  if ([ "pre", "in", "live" ].includes(state)) return false;
return [ type.description, type.shortDetail, isStatusObject ? status.description : "", isStatusObject ? status.shortDetail : "", competition.statusDescription, statusText ].some(ihFinalWord);
}
