/* PART of index.html. Inside , piece 1 of 2. */
  /* LOCKED INPUT renderDayLeagues: owner order, do not change. */
  async function renderDayLeagues(offset) {
    const select = document.getElementById("leagueSelect"); if (!select) return null;
    const statusEl = document.getElementById("hockeyCatalogStatus");
    const info = await dayInfo(offset);
    const rows = info.leagues.slice(), cur = select.selectedOptions && select.selectedOptions[0];
    if (cur && /^ih_/.test(cur.value) && !rows.some(function (r) { return "ih_" + r.id === cur.value; })) {
      rows.push({ id: String(cur.dataset.iceHockeyTournamentId || cur.value.slice(3)), name: String(cur.dataset.iceHockeyLeagueName || ""), category: String(cur.dataset.iceHockeyCategory || ""), seasonId: String(cur.dataset.iceHockeySeasonId || ""), friendly: cur.dataset.catalogFriendly === "1" });
    }
    window.__ihLeagueNote = rows.length ? "" : "No leagues with matches " + (offset ? "tomorrow" : "today") + ". Try " + (offset ? "Today" : "Tomorrow") + ".";
    renderLeagueOptions(select, rows);
    try { if (typeof window.ihRememberLeagueNames === "function") window.ihRememberLeagueNames(rows); } catch (_nmE) {}
    if (statusEl) statusEl.textContent = "";
    window.__ihHockeyCatalogState = { count: rows.length, status: { source: "Sportradar day schedule", day: info.localDate }, at: Date.now() };
    try { engineDebug("League list refreshed from the Sportradar day schedule", { day: info.localDate, leagues: rows.length, matches: info.events.length }); } catch (_e) {}
    return info;
  }
  /* END LOCKED INPUT */
  window.ihRenderDayLeagues = renderDayLeagues;
  window.ihDayInfo = dayInfo;

  function localDateKeyFromTimestamp(ts) {
    const d = new Date(Number(ts) * 1000);
    if (Number.isNaN(d.getTime())) return "";
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  }
  function displayDate(ts) {
    const d = new Date(Number(ts) * 1000);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  /* LOCKED INPUT gismoMatches: owner order, do not change. */
  function gismoMatches(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return [];
    if (Array.isArray(data.matches)) return data.matches;
    if (Array.isArray(data.events)) return data.events;
    if (data.data && Array.isArray(data.data.matches)) return data.data.matches;
    if (data.data && Array.isArray(data.data.events)) return data.data.events;
    return [];
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT seasonEvents: owner order, do not change. */
  async function seasonEvents(meta) {
    if (!meta || !meta.seasonId) throw new Error("Sportradar did not provide a current season ID for this competition.");
    const seasonId = String(meta.seasonId);
    const paths = ["stats_season_fixtures2/" + encodeURIComponent(seasonId), "stats_season_fixtures2/" + encodeURIComponent(seasonId) + "/1"];
    let matches = [], success = 0, failures = [];
    for (let i = 0; i < paths.length; i++) {
      try {
        const data = await srGet(paths[i], 900000, 18000);
        success++;
        const rows = gismoMatches(data);
        if (rows.length) { matches = rows; break; }
      } catch (error) {
        failures.push(paths[i] + ": " + String(error && error.message || error));
      }
    }
    if (!success) throw new Error("Could not retrieve Sportradar season fixtures: " + failures.join("; "));
    if (!matches.length && failures.length) {
      throw new Error("Sportradar season fixture retrieval is incomplete: no matches were returned by a successful request and another configured request failed. " + failures.join("; "));
    }
    const out = [], seen = new Set();
    matches.forEach(function (match) {
      if (!match || typeof match !== "object") return;
      const raw = Object.assign({}, match);
      raw._tournamentName = raw._tournamentName || meta.name;
      raw._utid = raw._utid != null ? raw._utid : (raw.utid != null ? raw.utid : meta.id);
      raw._seasonid = raw._seasonid != null ? raw._seasonid : (raw.seasonid != null ? raw.seasonid : seasonId);
      const event = srMatchToHockeyEvent(raw);
      if (!event || !event.id || !event.startTimestamp || seen.has(event.id)) return;
      seen.add(event.id);
      event.provider = "sportradar-gismo";
      out.push(event);
    });
    out.sort(function (a, b) { return a.startTimestamp - b.startTimestamp; });
    window.__ihHockeySeasonFetchDiag = { competition: meta.name, tournamentId: String(meta.id), seasonId: seasonId, returned: out.length, requestsSucceeded: success, requestFailures: failures, at: Date.now() };
    return out;
  }
  /* END LOCKED INPUT */
