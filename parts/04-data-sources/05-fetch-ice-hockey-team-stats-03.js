/* PART of index.html. Inside , piece 2 of 2. */
  /* LOCKED INPUT resolveTeamId: owner order, do not change. */
  async function resolveTeamId(name, currentId, meta) {
    const wanted = norm(name);
    if (currentId && wanted) {
      const picked = window.__ihPickedFixtureTeams || null;
      const sameCompetition = !!(picked && (!picked.tournamentId || String(picked.tournamentId) === String(meta.id)));
      const pickedPairs = sameCompetition ? [picked.A, picked.B].filter(Boolean) : [];
      if (pickedPairs.some(function (pair) { return pair.id != null && String(pair.id) === String(currentId) && norm(pair.name) === wanted; })) return String(currentId);
      const fixtureSelect = document.getElementById("fixtureSelect");
      const fixtureOption = fixtureSelect && fixtureSelect.selectedOptions ? fixtureSelect.selectedOptions[0] : null;
      const ds = fixtureOption && fixtureOption.dataset || {};
      const fixturePairs = [[ds.home, ds.homeId], [ds.away, ds.awayId]];
      if (fixturePairs.some(function (pair) { return pair[1] != null && String(pair[1]) === String(currentId) && norm(pair[0]) === wanted; })) return String(currentId);
    }
    const teams = await leagueTeams(meta);
    if (currentId) {
      const byId = teams.filter(function (team) { return String(team.id) === String(currentId); });
      if (byId.length === 1 && norm(byId[0].name) === wanted) return byId[0].id;
    }
    const exact = teams.filter(function (team) { return norm(team.name) === wanted || norm(team.shortName) === wanted; });
    if (exact.length === 1) return exact[0].id;
    if (exact.length > 1) throw new Error("The team name \"" + name + "\" matches more than one Sportradar team in this competition. Select the exact team from the fixture list.");
    const partial = teams.filter(function (team) { const n = norm(team.name); return n && (n.indexOf(wanted) !== -1 || wanted.indexOf(n) !== -1); });
    if (partial.length === 1) return partial[0].id;
    throw new Error("Could not uniquely match \"" + name + "\" to a Sportradar team in " + meta.name + ". Choose the team from a listed fixture or the team suggestions.");
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT fetchTeamMatches: owner order, do not change. */
  async function fetchTeamMatches(teamId, limit) {
    const n = Math.max(1, Math.min(100, Number(limit) || 30));
    const data = await srGet("stats_team_lastx/" + encodeURIComponent(teamId) + "/" + n, 60000, 18000);
    return gismoMatches(data);
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT mergeEvents: owner order, do not change. */
  function mergeEvents(lists, meta) {
    const byId = new Map();
    (lists || []).forEach(function (list) {
      (list || []).forEach(function (item) {
        if (!item || typeof item !== "object") return;
        let event = null;
        if (item.homeTeam && item.awayTeam && item.status && item.id != null) {
          event = item;
        } else {
          const raw = Object.assign({}, item);
          const rawSeason = String(raw._seasonid != null ? raw._seasonid : (raw.seasonid != null ? raw.seasonid : raw.seasonId != null ? raw.seasonId : ""));
          if (raw._utid == null && raw.utid == null && meta && meta.seasonId && rawSeason === String(meta.seasonId)) raw._utid = meta.id;
          event = srMatchToHockeyEvent(raw);
        }
        if (!event || !event.id) return;
        event.provider = "sportradar-gismo";
        const prior = byId.get(String(event.id));
        if (!prior) byId.set(String(event.id), event);
        else {
          if (!Number.isFinite(hockeyFinalGoals(prior.homeScore)) && Number.isFinite(hockeyFinalGoals(event.homeScore))) byId.set(String(event.id), event);
        }
      });
    });
    return Array.from(byId.values()).sort(function (a, b) { return (Number(b.startTimestamp) || 0) - (Number(a.startTimestamp) || 0); });
  }
  /* END LOCKED INPUT */
