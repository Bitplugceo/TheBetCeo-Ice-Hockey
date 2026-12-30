/* PART of index.html. Inside , piece 2 of 2. */
  window.srHockeySeasonEvents = seasonEvents;
  /* LOCKED INPUT loadFixturesIceHockey: owner order, do not change. */
  window.loadFixturesIceHockey = async function (league, offset, myToken, absoluteDateKey) {
    const select = document.getElementById("fixtureSelect");
    const meta = window.getSelectedIceHockeyLeagueMeta();
    if (!select || !meta) return;
    const targetKey = absoluteDateKey || getLocalDateKey(offset || 0);
    const rawKey = String(targetKey || "");
    const localDate = /^\d{8}$/.test(rawKey) ? rawKey.slice(0, 4) + "-" + rawKey.slice(4, 6) + "-" + rawKey.slice(6, 8) : (rawKey || localDateKeyFromTimestamp(Date.now() / 1000));
    const todayKey = localDateKeyFromTimestamp(Date.now() / 1000);
    let all = [], failed = "";
    /* Design: today's and tomorrow's matches come from the day schedule already in memory, so opening a league never waits
       for its whole season file; that file is read with the team histories. */
    let day = null;
    if (!absoluteDateKey) { try { day = await dayInfo(offset || 0); } catch (_d) { day = null; } }
    if (day) all = day.events.filter(function (event) { return event.lkey === "ih_" + meta.id; });
    else { try { all = await seasonEvents(meta); } catch (error) { failed = error && error.message ? error.message : String(error); } }
    if (myToken !== _fixtureLoadToken) return;
    const events = all.filter(function (event) {
      if (localDateKeyFromTimestamp(event.startTimestamp) !== localDate) return false;
      const finished = event.status.type === "finished";
      const started = event.status.type === "inprogress" || (!finished && event.startTimestamp * 1000 <= Date.now());
      if (started) return false;
      if (finished && !(localDate < todayKey)) return false;
      if (event.status.type === "canceled" || event.status.type === "postponed") return false;
      return !!(event.homeTeam.name && event.awayTeam.name);
    }).sort(function (a, b) { return a.startTimestamp - b.startTimestamp; });
    select.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    if (events.length) first.textContent = "- Select match -";
    else if (failed) first.textContent = "Unable to verify Sportradar fixtures — see status";
    else first.textContent = "No Sportradar matches returned for this date";
    select.appendChild(first);
    events.forEach(function (event) {
      const option = document.createElement("option");
      option.value = String(event.id);
      let resultText = "";
      if (event.status.type === "finished") {
        const homeGoals = hockeyFinalGoals(event.homeScore), awayGoals = hockeyFinalGoals(event.awayScore);
        const description = String(event.status.description || "").toLowerCase();
        const suffix = /penalt|shootout/.test(description) ? " (SO)" : /overtime|aot|extra/.test(description) ? " (OT)" : "";
        if (Number.isInteger(homeGoals) && Number.isInteger(awayGoals)) resultText = " · FT " + homeGoals + "–" + awayGoals + suffix;
      }
      option.textContent = (resultText ? displayDate(event.startTimestamp) : new Date(event.startTimestamp * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })) + " " + event.homeTeam.name + " vs " + event.awayTeam.name + resultText;
      option.dataset.home = event.homeTeam.name;
      option.dataset.homeId = event.homeTeam.id;
      option.dataset.away = event.awayTeam.name;
      option.dataset.awayId = event.awayTeam.id;
      option.dataset.eventDate = new Date(event.startTimestamp * 1000).toISOString();
      option.dataset.eventTimestamp = String(event.startTimestamp);
      option.dataset.eventId = String(event.id);
      option.dataset.srMatchId = String(event.id);
      option.dataset.tournamentId = meta.id;
      option.dataset.seasonId = meta.seasonId || "";
      option.dataset.source = "sportradar";
      option.dataset.venueName = String(event.venue && event.venue.name || "");
      option.dataset.venueCity = String(event.venue && event.venue.city && event.venue.city.name || "");
      option.dataset.venueCountry = String(event.venue && event.venue.country && event.venue.country.name || "");
      option.dataset.neutralSite = String(event.neutral === true);
      select.appendChild(option);
    });
    select.value = "";
    try {
      engineDebug("Ice hockey fixtures loaded", { league: meta.name, date: localDate, count: events.length, seasonRecords: all.length, source: day ? "day schedule" : "season fixtures", error: failed || undefined });
    } catch (_e) {}
    const statusEl = document.getElementById("hockeyCatalogStatus");
    if (statusEl) statusEl.textContent = failed ? "❌ Fixture retrieval failed for " + meta.name + ": " + failed : "";
    const pend = window.__ihPendingFixture; window.__ihPendingFixture = null;
    if (pend && Array.from(select.options).some(function (o) { return o.value === pend; })) { select.value = pend; try { onFixtureSelect(); } catch (_e) {} }
  };
  /* END LOCKED INPUT */

  /* LOCKED INPUT ihLoadDayFixtures: owner order, do not change. */
  window.ihLoadDayFixtures = async function (offset, myToken) {
    const select = document.getElementById("fixtureSelect"); if (!select) return;
    const tok = myToken != null ? myToken : _fixtureLoadToken;
    let info = null, failed = "";
    try { info = await renderDayLeagues(offset); } catch (e) { failed = String(e && e.message || e); }
    if (tok !== _fixtureLoadToken || (document.getElementById("leagueSelect") || {}).value) return;
    select.innerHTML = "";
    const first = document.createElement("option"); first.value = "";
    const evs = info ? info.events : [];
    first.textContent = evs.length ? "- Select match -" : failed ? "Unable to load Sportradar matches — see status" : "No matches " + (offset ? "tomorrow" : "today") + ". Try " + (offset ? "Today" : "Tomorrow") + ".";
    select.appendChild(first);
    evs.forEach(function (event) {
      const o = document.createElement("option");
      o.value = String(event.id);
      o.textContent = new Date(event.startTimestamp * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + " " + event.homeTeam.name + " vs " + event.awayTeam.name + " · " + event.leagueName;
      o.dataset.home = event.homeTeam.name; o.dataset.homeId = event.homeTeam.id; o.dataset.away = event.awayTeam.name; o.dataset.awayId = event.awayTeam.id;
      o.dataset.eventDate = new Date(event.startTimestamp * 1000).toISOString(); o.dataset.eventTimestamp = String(event.startTimestamp);
      o.dataset.eventId = String(event.id); o.dataset.srMatchId = String(event.id); o.dataset.tournamentId = event.lkey.slice(3); o.dataset.seasonId = event.seasonId || "";
      o.dataset.source = "sportradar"; o.dataset.league = event.lkey;
      select.appendChild(o);
    });
    select.value = "";
    const statusEl = document.getElementById("hockeyCatalogStatus");
    if (statusEl) statusEl.textContent = failed ? "❌ Sportradar day schedule: " + failed : "";
    try { engineDebug("Ice hockey matches loaded for every league", { day: info && info.localDate, count: evs.length, error: failed || undefined }); } catch (_e) {}
  };
  /* END LOCKED INPUT */

  /* LOCKED INPUT leagueTeams: owner order, do not change. */
  async function leagueTeams(meta) {
    const evs = await seasonEvents(meta);
    const byId = new Map();
    evs.forEach(function (ev) { [ev.homeTeam, ev.awayTeam].forEach(function (t) { if (t && t.id && t.name && !byId.has(t.id)) byId.set(t.id, { id: t.id, name: t.name, shortName: t.shortName }); }); });
    return Array.from(byId.values());
  }
  /* END LOCKED INPUT */
  window.srHockeyTeamsForLeague = async function (query) {
    const meta = window.getSelectedIceHockeyLeagueMeta();
    if (!meta) return [];
    const q = norm(query);
    if (q.length < 2) return [];
    const teams = await leagueTeams(meta);
    return teams.map(function (t) {
      const n = norm(t.name), sn = norm(t.shortName);
      const score = n === q ? 1 : n.indexOf(q) === 0 || sn.indexOf(q) === 0 ? 0.9 : n.indexOf(q) !== -1 || sn.indexOf(q) !== -1 ? 0.7 : 0;
      return { id: t.id, name: t.name, score: score };
    }).filter(function (t) { return t.score > 0; }).sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); }).slice(0, 20);
  };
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
  /* LOCKED INPUT fetchIceHockeyTeamStats: owner order, do not change. */
  window.fetchIceHockeyTeamStats = async function () {
    const league = String(document.getElementById("leagueSelect")?.value || "");
    const meta = window.getSelectedIceHockeyLeagueMeta();
    const nameA = String(document.getElementById("teamAName")?.value || "").trim();
    const nameB = String(document.getElementById("teamBName")?.value || "").trim();
    const button = document.getElementById("fetchBtn");
    if (!meta || !window.isIceHockeyLeague(league)) { setStatusText("❌ Select an ice hockey league first.", "err"); return { ok: false }; }
    if (!meta.seasonId) { setStatusText("❌ Sportradar lists this competition but supplied no current season ID. Fixtures/history cannot be verified for this league.", "err"); return { ok: false }; }
    if (!nameA || !nameB) { setStatusText("❌ Enter both team names first.", "err"); return { ok: false }; }
    if (norm(nameA) === norm(nameB)) { setStatusText("❌ Team A and Team B must be different teams.", "err"); return { ok: false }; }
    if (button) button.disabled = true;
    setFetchAuditIssues([]);
    resetResultsTable();
    setStatusHTML('<span class="spinner"></span>Fetching selected-season fixtures and team histories from Sportradar...', "loading");
    try {
      if (g_activeFetchController) g_activeFetchController.abort();
      g_activeFetchController = new AbortController();
      window.__abortSignal = g_activeFetchController.signal;
      const idA = await resolveTeamId(nameA, selectedTeamIds.A, meta);
      const idB = await resolveTeamId(nameB, selectedTeamIds.B, meta);
      if (idA === idB) throw new Error("Team A and Team B resolved to the same Sportradar competitor ID.");
      selectedTeamIds.A = idA;
      selectedTeamIds.B = idB;
      const jobs = await Promise.allSettled([
        fetchTeamMatches(idA, 30),
        fetchTeamMatches(idB, 30),
        srGet("stats_team_versus/" + encodeURIComponent(idA) + "/" + encodeURIComponent(idB), 60000, 18000).then(function (data) { return gismoMatches(data); }),
        seasonEvents(meta)
      ]);
      const value = function (index) { return jobs[index].status === "fulfilled" ? jobs[index].value : []; };
      const rawA = value(0), rawB = value(1), rawH2H = value(2), seasonRows = value(3);
      const historyFailures = [];
      jobs.forEach(function (job, index) {
        if (job.status === "rejected") historyFailures.push(["Team A last-X", "Team B last-X", "head-to-head", "selected season fixtures"][index] + ": " + String(job.reason && job.reason.message || job.reason));
      });
      if (jobs[0].status === "rejected" && jobs[1].status === "rejected" && jobs[3].status === "rejected") {
        throw new Error("Sportradar could not return either team's history or the selected season fixtures. " + historyFailures.join("; "));
      }
      window.__fixtureTournamentId = meta.id || null;
      { const sel = document.getElementById("fixtureSelect"), own = sel && sel.value && seasonRows.find(function (r) { return r && String(r.id) === sel.value; });
        if (own && own.neutral === true) window.__ihFixtureNeutral = true; }
      const fixtureAsOf = (function () { try { return getCurrentFixtureMeta().eventDate || null; } catch (_fa) { return null; } })();
      let eventsA = mergeEvents([rawA, rawH2H, seasonRows], meta);
      let eventsB = mergeEvents([rawB, rawH2H, seasonRows], meta);
      let statsA = hockeyProcessTeamEvents(eventsA, idA, "Team A", meta.id || null, fixtureAsOf);
      let statsB = hockeyProcessTeamEvents(eventsB, idB, "Team B", meta.id || null, fixtureAsOf);
      const deeperJobs = [];
      if (statsA.scoredList.length < 10) deeperJobs.push(fetchTeamMatches(idA, 100).then(function (rows) { return ["A", rows]; }).catch(function (error) { return ["A", [], error]; }));
      if (statsB.scoredList.length < 10) deeperJobs.push(fetchTeamMatches(idB, 100).then(function (rows) { return ["B", rows]; }).catch(function (error) { return ["B", [], error]; }));
      if (deeperJobs.length) {
        const deeper = await Promise.all(deeperJobs);
        deeper.forEach(function (entry) {
          /* when the last 100 do not load, the last 30 that did load stay */
          if (entry[2]) { historyFailures.push("Team " + entry[0] + " last-100 expansion: " + String(entry[2].message || entry[2])); return; }
          if (entry[0] === "A") eventsA = mergeEvents([entry[1], rawA, rawH2H, seasonRows], meta);
          else eventsB = mergeEvents([entry[1], rawB, rawH2H, seasonRows], meta);
        });
        statsA = hockeyProcessTeamEvents(eventsA, idA, "Team A", meta.id || null, fixtureAsOf);
        statsB = hockeyProcessTeamEvents(eventsB, idB, "Team B", meta.id || null, fixtureAsOf);
      }
      window.__lastEventsA = eventsA;
      window.__lastEventsB = eventsB;
      const totalA = statsA.scoredList.length, totalB = statsB.scoredList.length;
      const diagnostics = {
        league: meta.name, tournamentId: meta.id, seasonId: meta.seasonId,
        sourceCounts: { teamA_last30: rawA.length, teamB_last30: rawB.length, h2h: rawH2H.length, selectedSeason: seasonRows.length },
        acceptedHistory: { teamA: totalA, teamB: totalB }, failures: historyFailures
      };
      try { engineDebug("Sportradar ice-hockey history reconciliation", diagnostics); } catch (_e) {}
      if (!totalA || !totalB) {
        const missingSide = !totalA && !totalB ? "both teams" : (!totalA ? nameA : nameB);
        throw new Error("Sportradar returned incomplete competition history for " + missingSide + ". Accepted completed matches: " + nameA + " " + totalA + ", " + nameB + " " + totalB + ". Raw records: last-30 " + rawA.length + "/" + rawB.length + ", selected-season " + seasonRows.length + ", H2H " + rawH2H.length + ". The engine has not treated missing history as zero or marked this fetch complete. " + (historyFailures.length ? "Provider details: " + historyFailures.join("; ") : "Check whether the provider has completed results for this team in the selected competition."));
      }
      AppState.context.data = defaultMassacreFetchContext();
      AppState.context.data.league = league;
      /* the list of meetings did not load: that is not the same as never having met, so nothing is played (as in basketball); an answer without data is an answer */
      if (jobs[2].status === "rejected" && !/usable Gismo data|empty data payload/.test(String(jobs[2].reason && jobs[2].reason.message))) AppState.context.data.h2hIncomplete = { failedRequests: ["stats_team_versus"], at: Date.now() };
      g_fetchMeta = defaultFetchMeta();
      g_fetchMeta.A.ft = { source: "sportradar_gismo", venueReliable: !!statsA.venueReliable };
      g_fetchMeta.B.ft = { source: "sportradar_gismo", venueReliable: !!statsB.venueReliable };
      AppState.injuries.A = defaultInjuryMeta();
      AppState.injuries.B = defaultInjuryMeta();
      hideInjuryBox("A"); hideInjuryBox("B");
      updateTeamUIFromStats("A", statsA);
      updateTeamUIFromStats("B", statsB);
      let h2hInfo = { ok: false, count: 0 };
      try { h2hInfo = extractH2HFromEvents(idA, idB); }
      catch (h2hError) { try { engineDebug("Ice hockey H2H failed", { error: h2hError && h2hError.message || String(h2hError) }); } catch (_e) {} }
      ihNoteGames([idA, idB], [nameA, nameB], meta, fixtureAsOf, [statsA, statsB], [eventsA, eventsB]);
      const tagA = document.getElementById("aAutoTag");
      const tagB = document.getElementById("bAutoTag");
      if (tagA) tagA.style.display = "inline";
      if (tagB) tagB.style.display = "inline";
      [["a", totalA], ["b", totalB]].forEach(function (x) { const it = document.getElementById(x[0] + "IntegrityTag"); if (!it) return; const n = Math.min(10, x[1]); it.style.display = n ? "inline" : "none"; it.style.color = n >= 5 ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + n + "/10 games"; });
      const partial = totalA < 5 || totalB < 5 || historyFailures.length > 0 || jobs[2].status === "rejected";
      const statusMessage = "✅ Sportradar history loaded — " + nameA + ": " + totalA + " completed games; " + nameB + ": " + totalB + " completed games. Selected-season records were reconciled with team history" + (h2hInfo.ok ? "; " + h2hInfo.count + " head-to-head meetings found." : "; no verified head-to-head meeting found.") + (partial ? " ⚠ Partial coverage: inspect the fetch diagnostics before relying on this sample." : "");
      setStatusText(statusMessage, partial ? "note" : "ok");
      validateFetchSection();
      try { engineDebug("Ice hockey team history loaded", Object.assign({}, diagnostics, { h2hAccepted: h2hInfo.count, partial: partial })); } catch (_e) {}
      return { ok: true, partial: partial, teamA: statsA, teamB: statsB, diagnostics: diagnostics };
    } catch (error) {
      setStatusText("❌ " + (error && error.message || String(error)), "err");
      try { engineDebug("Ice hockey fetch failed", { error: error && error.message || String(error), league: meta.name, tournamentId: meta.id, seasonId: meta.seasonId }); } catch (_e) {}
      return { ok: false, error: error && error.message || String(error) };
    } finally {
      if (button) button.disabled = false;
      unlockFetchBtn();
      if (window.__abortSignal === (g_activeFetchController && g_activeFetchController.signal)) window.__abortSignal = null;
    }
  };
  /* END LOCKED INPUT */
  function boot() {
    const select = document.getElementById("leagueSelect");
    if (!select) return;
    loadLeagueOptions();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
