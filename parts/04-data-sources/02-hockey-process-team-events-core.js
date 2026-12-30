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
      opponentId: isHome ? awayId : homeId,
      completed: true,
      provider: "sportradar-gismo-ice-hockey",
      overtime: wentOvertime,
      venueCity: ev.venue?.city?.name || null,
      venueState: ev.venue?.stadium?.name || ev.venue?.name || null,
    });
  });
  games.splice(0, games.length, ...GamesUsed.recent(games, Number.isFinite(asOfMs) ? asOfMs : Date.now(), function (g) { return g.ts * 1000; })); /* this season and the last one, the newest first */
  const overall = games.slice(0, 10);
  const homeGames = games.filter(function (g) { return g.isHome; }).slice(0, 10);
  const awayGames = games.filter(function (g) { return !g.isHome; }).slice(0, 10);
  const pick = function (arr, field) { return arr.map(function (g) { return g[field]; }); };
  const row = function (g) { return {
    eventId: g.eventId, date: g.date, isHome: g.isHome, myFT: g.myFT, oppFT: g.oppFT,
    finalMyFT: g.finalMyFT, finalOppFT: g.finalOppFT,
    regulationScore: g.regulationScore, opponentRegulationScore: g.opponentRegulationScore,
    competitionId: g.competitionId, competitionName: g.competitionName,
    teamId: g.teamId, opponentId: g.opponentId, completed: true, provider: g.provider, overtime: g.overtime, shootout: g.shootout,
    periods: g.periods,
  }; };
  const periodSeries = function (arr, who) {
    const out = { 1: [], 2: [], 3: [], 4: [] };
    arr.forEach(function (g) {
      if (!g.periods) return;
      for (let i = 0; i < 3; i++) out[i + 1].push(g.periods[who][i]);
      out[4].push(who === "mine" ? g.periods.myOT : g.periods.oppOT);
    });
    return out;
  };
  const out = Object.assign({}, empty, {
    scoredList: pick(overall, "myFT"), allowedList: pick(overall, "oppFT"),
    homeScoredList: pick(homeGames, "myFT"), homeAllowedList: pick(homeGames, "oppFT"),
    awayScoredList: pick(awayGames, "myFT"), awayAllowedList: pick(awayGames, "oppFT"),
    scoredDates: pick(overall, "date"), allowedDates: pick(overall, "date"),
    ftScoredDates: pick(overall, "date"), ftAllowedDates: pick(overall, "date"),
    homeScoredDates: pick(homeGames, "date"), homeAllowedDates: pick(homeGames, "date"),
    awayScoredDates: pick(awayGames, "date"), awayAllowedDates: pick(awayGames, "date"),
    periodScored: periodSeries(overall, "mine"), periodAllowed: periodSeries(overall, "opp"),
    periodHomeScored: periodSeries(homeGames, "mine"), periodHomeAllowed: periodSeries(homeGames, "opp"),
    periodAwayScored: periodSeries(awayGames, "mine"), periodAwayAllowed: periodSeries(awayGames, "opp"),
    eventIds: pick(overall, "eventId"),
    skippedOvertimeWithoutRegulation: skippedOvertimeWithoutRegulation,
    overallGameRows: overall.map(row),
    venueGameRows: { home: homeGames.map(row), away: awayGames.map(row) },
    lastGameDate: overall[0]?.date || "",
    lastGameCity: overall[0]?.venueCity || null,
    lastGameState: overall[0]?.venueState || null,
    venueReliable: homeGames.length >= 3 && awayGames.length >= 3,
  });
  out.scored = out.scoredList.slice();
  out.allowed = out.allowedList.slice();
  out.scored10 = out.scoredList.slice();
  out.allowed10 = out.allowedList.slice();
  const ids = out.overallGameRows.map(function (r) { return r.eventId; });
  const aligned = out.overallGameRows.length === out.scoredList.length && out.scoredList.length === out.allowedList.length && new Set(ids).size === ids.length;
  out.inputIntegrity = {
    ok: aligned && out.overallGameRows.length >= 5,
    overallAligned: aligned,
    completeOverall: aligned ? out.overallGameRows.length : 0,
    completeH1: 0,
    h1Aligned: true,
    overallGameRows: out.overallGameRows,
    label: label || "",
  };
  return out;
}
/* END LOCKED INPUT */
