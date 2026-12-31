/* PART of index.html. */
      opponentId: isHome ? awayId : homeId,
      completed: true,
      provider: "sportradar-gismo-ice-hockey",
      overtime: wentOvertime,
      venueCity: ev.venue?.city?.name || null,
      venueState: ev.venue?.stadium?.name || ev.venue?.name || null,
    });
  });
  games.splice(0, games.length, ...GamesUsed.recent(games, Number.isFinite(asOfMs) ? asOfMs : Date.now(), function (g) { return g.ts * 1000; })); /* this season and the last one, the newest first */
  const overall = games.slice(0, 5);
  const homeGames = games.filter(function (g) { return g.isHome; }).slice(0, 5);
  const awayGames = games.filter(function (g) { return !g.isHome; }).slice(0, 5);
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
  out.scored5 = out.scoredList.slice();
  out.allowed5 = out.allowedList.slice();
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
