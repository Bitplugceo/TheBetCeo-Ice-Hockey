/* PART of index.html. Inside , piece 1 of 2. */
  /* LOCKED INPUT fetchCatalogFromFeed: owner order, do not change. */
  async function fetchCatalogFromFeed() {
    const paths = [
      "config_tree_mini/41/0/" + SR_HOCKEY_SPORT_ID,
      "config_tree_mini/41/0/" + SR_HOCKEY_SPORT_ID + "/0",
      "config_tournaments/1/" + SR_HOCKEY_SPORT_ID
    ];
    const diag = { tried: [], requested: paths.length, succeeded: 0, failed: 0, uniqueCompetitions: 0, complete: false, at: Date.now() };
    window.__ihHockeyCatalogDiag = diag;
    const results = await Promise.allSettled(paths.map(function (path) { return srGet(path, 600000, 18000); }));
    const rows = new Map();
    results.forEach(function (result, index) {
      if (result.status !== "fulfilled") {
        diag.failed++;
        diag.tried.push({ path: paths[index], ok: false, error: String(result.reason && result.reason.message || result.reason) });
        return;
      }
      diag.succeeded++;
      const found = [];
      collectTournaments(result.value, "", found);
      diag.tried.push({ path: paths[index], ok: true, tournaments: found.length });
      found.forEach(function (tournament) {
        if (tournament.outdated) return;
        const prior = rows.get(tournament.id);
        if (!prior || (!prior.seasonId && tournament.seasonId) || (prior.category === "International" && tournament.category !== "International")) {
          rows.set(tournament.id, tournament);
        }
      });
    });
    diag.uniqueCompetitions = rows.size;
    diag.complete = diag.succeeded === paths.length && rows.size > 0;
    if (!rows.size) throw new Error("Sportradar returned no usable competitions from " + diag.succeeded + "/" + paths.length + " catalogue requests.");
    return { rows: Array.from(rows.values()), status: { complete: diag.complete, succeeded: diag.succeeded, requested: paths.length, failed: diag.failed, at: diag.at } };
  }
  /* END LOCKED INPUT */
  async function getCatalog() {
    if (leagueCatalogPromise) return leagueCatalogPromise;
    leagueCatalogPromise = (async function () {
      const cached = readCache();
      const cacheAge = cached ? Math.max(0, Date.now() - Number(cached.at || 0)) : Infinity;
      const cacheStatus = cached && cached.status ? cached.status : { complete: false, succeeded: 0, requested: 0, failed: 0 };
      if (cached && cacheAge < CACHE_TTL_MS) {
        return { rows: cached.rows, status: Object.assign({}, cacheStatus, { cached: true, stale: false, ageMs: cacheAge }) };
      }
      try {
        const fresh = await fetchCatalogFromFeed();
        writeCache(fresh.rows, fresh.status);
        return { rows: fresh.rows, status: Object.assign({}, fresh.status, { cached: false, stale: false, ageMs: 0 }) };
      } catch (error) {
        const failure = String(error && error.message || error);
        if (cached) return { rows: cached.rows, status: Object.assign({}, cacheStatus, { cached: true, stale: true, ageMs: cacheAge, error: failure }) };
        throw error;
      }
    })();
    try { return await leagueCatalogPromise; }
    finally { leagueCatalogPromise = null; }
  }
  function sortRows(rows) {
    const cmp = function (a, b) { return String(a).localeCompare(String(b), undefined, { sensitivity: "base", numeric: true }); };
    return rows.slice().sort(function (a, b) { return cmp(a.category, b.category) || cmp(a.name, b.name) || cmp(a.id, b.id); });
  }
  function catalogStatusText(status, count) {
    status = status || {};
    if (status.stale) return "⚠ Showing " + count + " saved Sportradar competitions because the latest catalogue refresh failed. " + String(status.error || "") + "";
    if (status.failed) return "⚠ " + count + " competitions discovered; catalogue is PARTIAL (" + status.succeeded + "/" + status.requested + " discovery requests succeeded). Missing competitions are possible.";
    if (status.complete) return "✓ " + count + " competitions returned by all configured Sportradar discovery requests. This is provider coverage, not a guarantee of every league worldwide.";
    return count + " competitions returned by Sportradar. Coverage status not fully verified.";
  }
  function renderLeagueOptions(select, rows) {
    const oldValue = String(select.value || "");
    select.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "- Select League -";
    select.appendChild(placeholder);
    sortRows(rows).forEach(function (row) {
      const option = document.createElement("option");
      option.value = "ih_" + row.id;
      option.textContent = row.category + " — " + row.name + (row.seasonId ? "" : " (no current season feed)");
      option.dataset.iceHockeyTournamentId = row.id;
      option.dataset.iceHockeySeasonId = row.seasonId || "";
      option.dataset.iceHockeyLeagueName = row.name;
      option.dataset.iceHockeyCategory = row.category;
      option.dataset.sport = SPORT;
      option.dataset.catalogFriendly = row.friendly ? "1" : "0";
      if (!row.seasonId) {
        option.disabled = true;
        option.dataset.fixtureAvailability = "no-season-id";
        option.title = "Sportradar lists this competition but did not return a current season identifier; automatic fixtures/history cannot be verified yet.";
      }
      select.appendChild(option);
    });
    select.value = oldValue && Array.from(select.options).some(function (o) { return o.value === oldValue && !o.disabled; }) ? oldValue : "";
    if (!select.value) select.selectedIndex = 0;
    try { if (window.ihLeaguePicker && typeof window.ihLeaguePicker.refresh === "function") window.ihLeaguePicker.refresh(); } catch (_e) {}
  }
  async function loadLeagueOptions() {
    const select = document.getElementById("leagueSelect");
    if (!select) return;
    const statusEl = document.getElementById("hockeyCatalogStatus");
