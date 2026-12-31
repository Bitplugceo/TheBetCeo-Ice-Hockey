/* PART of index.html. Inside , piece 2 of 2. */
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
      if (statsA.scoredList.length < 5) deeperJobs.push(fetchTeamMatches(idA, 100).then(function (rows) { return ["A", rows]; }).catch(function (error) { return ["A", [], error]; }));
      if (statsB.scoredList.length < 5) deeperJobs.push(fetchTeamMatches(idB, 100).then(function (rows) { return ["B", rows]; }).catch(function (error) { return ["B", [], error]; }));
      if (deeperJobs.length) {
        const deeper = await Promise.all(deeperJobs);
        deeper.forEach(function (entry) {
          /* when the last 50 do not load, the last 30 that did load stay */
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
      [["a", totalA], ["b", totalB]].forEach(function (x) { const it = document.getElementById(x[0] + "IntegrityTag"); if (!it) return; const n = Math.min(5, x[1]); it.style.display = n ? "inline" : "none"; it.style.color = n >= 5 ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + n + "/5 games"; });
      const partial = totalA < 5 || totalB < 5 || historyFailures.length > 0 || jobs[2].status === "rejected";
      const statusMessage = "✅ Sportradar history loaded — " + nameA + ": " + totalA + " completed games; " + nameB + ": " + totalB + " completed games. Selected-season records were reconciled with team history" + (h2hInfo.ok ? "; " + h2hInfo.count + " head-to-head meetings found." : "; no verified head-to-head meeting found.") + (partial ? " ⚠ Partial coverage: inspect the fetch diagnostics before relying on this sample." : "");
      setStatusText(statusMessage, partial ? "note" : "ok");
      validateFetchSection();
      try { engineDebug("Ice hockey team history loaded", Object.assign({}, diagnostics, { h2hAccepted: h2hInfo.count, partial: partial })); } catch (_e) {}
