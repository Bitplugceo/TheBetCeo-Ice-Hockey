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

