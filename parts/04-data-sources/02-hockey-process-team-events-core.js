/* PART of index.html. */
 


 
 
function hockeyEventTournamentId(ev) {
  if (!ev || typeof ev !== "object") return "";
  const t = ev.tournament && typeof ev.tournament === "object" ? ev.tournament : {};
  const ut = t.uniqueTournament && typeof t.uniqueTournament === "object" ? t.uniqueTournament : {};
  const candidates = [ut.id, ut._id, ev._utid, t._utid];
  for (let i = 0; i < candidates.length; i++) {
    const value = candidates[i];
    if (value != null && String(value).trim() !== "" && !/^(undefined|null)$/i.test(String(value).trim())) return String(value).trim();
  }
  return "";
}

/* LOCKED INPUT hockeyProcessTeamEvents: owner order, do not change. */
function hockeyProcessTeamEvents(events, teamId, label, fixtureTournamentId, predictionAsOf) {
  return hockeyProcessTeamEventsCore(events, teamId, label, fixtureTournamentId, predictionAsOf);
}
/* END LOCKED INPUT */

/* LOCKED INPUT hockeyProcessTeamEventsCore: owner order, do not change. */
function hockeyProcessTeamEventsCore(events, teamId, label, fixtureTournamentId, predictionAsOf) {
  const tid = String(teamId == null ? "" : teamId).trim();
  const fixtureTid = fixtureTournamentId != null && String(fixtureTournamentId).trim() !== "" ? String(fixtureTournamentId).trim() : null;
  const empty = {
    scoredList: [], allowedList: [], h1ScoredList: [], h1AllowedList: [],
    homeScoredList: [], homeAllowedList: [], awayScoredList: [], awayAllowedList: [],
    h1HomeScoredList: [], h1HomeAllowedList: [], h1AwayScoredList: [], h1AwayAllowedList: [],
    periodScored: { 1: [], 2: [], 3: [], 4: [] }, periodAllowed: { 1: [], 2: [], 3: [], 4: [] },
    periodHomeScored: { 1: [], 2: [], 3: [], 4: [] }, periodHomeAllowed: { 1: [], 2: [], 3: [], 4: [] },
    periodAwayScored: { 1: [], 2: [], 3: [], 4: [] }, periodAwayAllowed: { 1: [], 2: [], 3: [], 4: [] },
    scoredDates: [], allowedDates: [], ftScoredDates: [], ftAllowedDates: [], h1ScoredDates: [], h1AllowedDates: [],
    homeScoredDates: [], homeAllowedDates: [], awayScoredDates: [], awayAllowedDates: [],
    h1HomeScoredDates: [], h1HomeAllowedDates: [], h1AwayScoredDates: [], h1AwayAllowedDates: [],
    eventIds: [], overallGameRows: [], periodGameRows: [], venueGameRows: { home: [], away: [] }, venuePeriodGameRows: { home: [], away: [] },
    lastGameDate: "", inputIntegrity: { ok: false, completeOverall: 0, overallAligned: false, overallGameRows: [] },
  };
  if (!tid) return empty;
  const selectedOption = document.getElementById("leagueSelect")?.selectedOptions?.[0] || null;
  const selectedTournamentId = fixtureTid || String(selectedOption?.dataset?.iceHockeyTournamentId || "").trim() || null;
  const selectedSeasonId = String(selectedOption?.dataset?.iceHockeySeasonId || "").trim() || null;
  const seen = new Set();
  const games = [];
  let skippedOvertimeWithoutRegulation = 0;
  const asOfMs = predictionAsOf == null || predictionAsOf === "" ? NaN : ihParseEventTimeMs(predictionAsOf);
  (Array.isArray(events) ? events : []).forEach(function (ev) {
    if (!hockeyIsEvent(ev) || ev.id == null) return;
    const eventId = String(ev.id);
    if (seen.has(eventId)) return;
    seen.add(eventId);
    const status = String(ev.status?.type || "").toLowerCase();
    if (!(status === "finished" || status === "afterextratime" || status === "aftershootout" || status === "afterovertime" || ev.status?.finished === true)) return;
    if (Number.isFinite(asOfMs)) { const evMs = ihParseEventTimeMs(ev.startTimestamp); if (Number.isFinite(evMs) && evMs >= asOfMs) return; }
    const homeId = String(ev.homeTeam?.id ?? "");
    const awayId = String(ev.awayTeam?.id ?? "");
    if (!homeId || !awayId || homeId === awayId) return;
    const isHome = homeId === tid;
    if (!isHome && awayId !== tid) return;
    const tournamentId = hockeyEventTournamentId(ev);
    const eventSeasonId = String(ev.seasonId || ev._seasonid || "").trim();
    const matchesSelectedTournament = !!selectedTournamentId && String(tournamentId || "") === selectedTournamentId;
    const matchesSelectedSeason = !!selectedSeasonId && !!eventSeasonId && eventSeasonId === selectedSeasonId;
    if (selectedTournamentId && !matchesSelectedTournament && !matchesSelectedSeason) return;
    const mine = isHome ? ev.homeScore : ev.awayScore;
    const opp = isHome ? ev.awayScore : ev.homeScore;
    const myGoals = hockeyFinalGoals(mine);
    const oppGoals = hockeyFinalGoals(opp);
    if (!Number.isInteger(myGoals) || !Number.isInteger(oppGoals) || myGoals < 0 || oppGoals < 0) return;
    const ts = Number(ev.startTimestamp) || Math.floor(Date.parse(ev.startDate || ev.date || "") / 1000) || 0;
    const tournament = ev.tournament || {};
    const unique = tournament.uniqueTournament || {};
    const myP = hockeyPeriodGoals(mine), oppP = hockeyPeriodGoals(opp);
    const statusDesc = String(ev.status?.description || "").toLowerCase();
    const wentShootout = status === "aftershootout" || status === "afterpenalties" || Number.isFinite(myP.shootout) || Number.isFinite(oppP.shootout) || /penalt|shootout/.test(statusDesc);
    const wentOvertime = wentShootout || status === "afterextratime" || status === "afterovertime" || Number.isFinite(myP.ot) || Number.isFinite(oppP.ot) || /overtime|extra/.test(statusDesc);
    const regMine = Number.isFinite(myP.regulation) ? myP.regulation : (wentOvertime ? NaN : myGoals);
    const regOpp = Number.isFinite(oppP.regulation) ? oppP.regulation : (wentOvertime ? NaN : oppGoals);
    if (!Number.isFinite(regMine) || !Number.isFinite(regOpp)) {
      if (wentOvertime) skippedOvertimeWithoutRegulation++;
      return;
    }
    games.push({
      eventId: eventId,
      ts: ts,
      date: ts ? new Date(ts * 1000).toISOString() : null,
      isHome: isHome,
      myFT: regMine,
      oppFT: regOpp,
      finalMyFT: myGoals,
      finalOppFT: oppGoals,
      regulationScore: regMine,
      opponentRegulationScore: regOpp,
      periods: myP.periodsComplete && oppP.periodsComplete ? { mine: myP.p, opp: oppP.p, myOT: Number.isFinite(myP.ot) ? myP.ot : 0, oppOT: Number.isFinite(oppP.ot) ? oppP.ot : 0 } : null,
      shootout: wentShootout,
      competitionId: tournamentId == null ? null : String(tournamentId),
      competitionName: String(unique.name || tournament.name || ""),
      teamId: tid,
