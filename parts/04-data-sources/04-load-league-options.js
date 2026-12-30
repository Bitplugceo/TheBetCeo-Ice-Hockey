/* PART of index.html. Inside , piece 1 of 2. */
(function () {
  "use strict";
  const SPORT = "ice-hockey";
  const CACHE_KEY = "IH_SR_HOCKEY_LEAGUES_V1";
  const CACHE_TTL_MS = 15 * 60 * 1000;
  let leagueCatalogPromise = null;
  const norm = function (v) { return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); };
  const txt = function (v) { return String(v == null ? "" : v).trim(); };
  window.isIceHockeyLeague = function (league) { return /^ih_/.test(String(league || "").trim()); };
  window.getSelectedIceHockeyLeagueMeta = function () {
    const select = document.getElementById("leagueSelect");
    const option = select && select.selectedOptions ? select.selectedOptions[0] : null;
    if (!option || !window.isIceHockeyLeague(option.value)) return null;
    return {
      key: String(option.value),
      id: String(option.dataset.iceHockeyTournamentId || "").trim(),
      seasonId: String(option.dataset.iceHockeySeasonId || "").trim(),
      name: String(option.dataset.iceHockeyLeagueName || option.textContent || "").trim(),
      category: String(option.dataset.iceHockeyCategory || "").trim(),
    };
  };

  /* Design: The league list comes from the provider, not from a fixed short list. */
  /* LOCKED INPUT seasonIdValue: owner order, do not change. */
  function seasonIdValue(value) {
    if (value == null || value === "") return "";
    if (typeof value !== "object") return txt(value);
    const candidates = [value._sid, value.sid, value.seasonId, value.season_id, value.id, value._id, value.uid];
    for (let i = 0; i < candidates.length; i++) if (candidates[i] != null && candidates[i] !== "") return txt(candidates[i]);
    return "";
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT currentSeasonId: owner order, do not change. */
  function currentSeasonId(node) {
    if (!node || typeof node !== "object") return "";
    const direct = [node.currentseason, node.currentSeason, node.current_season, node.currentSeasonId,
      node.current_season_id, node.seasonid, node.seasonId, node._seasonid, node._sid];
    for (let i = 0; i < direct.length; i++) {
      const value = seasonIdValue(direct[i]);
      if (value) return value;
    }
    const seasons = Array.isArray(node.seasons) ? node.seasons : [];
    const current = seasons.find(function (x) { return x && (x.current === true || x.is_current === true || x.currentSeason === true); });
    return current ? seasonIdValue(current) : "";
  }
  /* END LOCKED INPUT */
  function collectTournaments(node, category, out) {
    if (Array.isArray(node)) { node.forEach(function (item) { collectTournaments(item, category, out); }); return; }
    if (!node || typeof node !== "object") return;
    let cat = category;
    const doc = txt(node._doc || node.doc || "").toLowerCase().replace(/[^a-z]/g, "");
    if (doc === "realcategory" || (node.cc && typeof node.cc === "object" && (node.tournaments || node.uniquetournaments))) {
      cat = txt((node.cc && node.cc.name) || node.name || category);
    }
    let tournamentId = node._utid != null ? node._utid : (node.utid != null ? node.utid : null);
    if (tournamentId == null && (doc === "uniquetournament" || node.uniqueTournament === true)) tournamentId = node._id != null ? node._id : node.id;
    if (tournamentId == null && node.uniqueTournament && typeof node.uniqueTournament === "object") {
      tournamentId = node.uniqueTournament.id != null ? node.uniqueTournament.id : node.uniqueTournament._id;
    }
    const seasonId = currentSeasonId(node);
    const name = txt(node.name || node.abbr || (node.uniqueTournament && node.uniqueTournament.name));
    const isTournamentNode = doc.indexOf("tournament") >= 0 || node._utid != null || node.utid != null || (!!seasonId && !!name);
    const virtualText = name + " " + (cat || "");
    const virtualCompetition = /\b(esport|e-sport|cyber|simulated|simulation|virtual|e-ice-hockey)\b/i.test(virtualText);
    if (tournamentId != null && name && isTournamentNode && !virtualCompetition) {
      const friendly = !!(node.friendly || node.isFriendly || /friendly/i.test(name));
      out.push({ id: String(tournamentId), name: name, category: cat || "International", seasonId: seasonId, friendly: friendly, outdated: node.outdated === true });
    }
    Object.keys(node).forEach(function (key) {
      const value = node[key];
      if (value && typeof value === "object") collectTournaments(value, cat, out);
    });
  }
  function readCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.rows) && cached.rows.length) return cached;
    } catch (_e) {}
    return null;
  }
  function writeCache(rows, status) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), rows: rows, status: status || null })); } catch (_e) {}
  }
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
    select.setAttribute("aria-busy", "true");
    if (statusEl) statusEl.textContent = "Discovering current ice-hockey competitions from Sportradar...";
    try {
      await renderDayLeagues(window.__ihFixtureDay || 0);
      select.removeAttribute("aria-busy");
      try { if (!select.value) { const e = document.getElementById("espnSection"); if (e) { e.style.display = "block"; if (typeof unlockSection === "function") unlockSection("espnSection"); } if (typeof loadFixtures === "function") loadFixtures(window.__ihFixtureDay || 0); } } catch (_e) {}
      return;
    } catch (dayError) {
      try { engineDebug("Sportradar day schedule unavailable: full league catalogue instead", { error: String(dayError && dayError.message || dayError) }); } catch (_e) {}
    }
    try {
      const catalogue = await getCatalog();
      const rows = catalogue && Array.isArray(catalogue.rows) ? catalogue.rows : [];
      if (!rows.length) throw new Error("Sportradar returned no current ice-hockey competitions.");
      renderLeagueOptions(select, rows);
      if (statusEl) statusEl.textContent = catalogStatusText(catalogue.status, rows.length);
      window.__ihHockeyCatalogState = { count: rows.length, status: catalogue.status || {}, at: Date.now() };
      try { engineDebug("Ice hockey league catalogue loaded", { competitions: rows.length, provider: "Sportradar Gismo", status: catalogue.status, noSeason: rows.filter(function (r) { return !r.seasonId; }).length }); } catch (_e) {}
    } catch (error) {
      select.innerHTML = "";
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Could not load Sportradar competitions — retrying";
      select.appendChild(option);
      if (statusEl) statusEl.textContent = "❌ " + String(error && error.message || error);
      try { if (window.ihLeaguePicker && typeof window.ihLeaguePicker.refresh === "function") window.ihLeaguePicker.refresh(); } catch (_e) {}
      try { engineDebug("Ice hockey league catalogue unavailable", { error: String(error && error.message || error), diag: window.__ihHockeyCatalogDiag || null }); } catch (_e) {}
      const attempt = (window.__ihHockeyCatalogRetries = (window.__ihHockeyCatalogRetries || 0) + 1);
      if (attempt <= 5) setTimeout(loadLeagueOptions, Math.min(60000, 5000 * Math.pow(2, attempt - 1)));
    } finally {
      select.removeAttribute("aria-busy");
    }
  }
  window.loadIceHockeyLeagueOptions = loadLeagueOptions;

  const dayCache = new Map();
  function localDateOf(offset) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + (Number(offset) || 0)); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }
  /* LOCKED INPUT dayInfo: owner order, do not change. */
  async function dayInfo(offset) {
    const localDate = localDateOf(offset);
    const hit = dayCache.get(localDate), now = Date.now(); if (hit && hit.p) return hit.p;
    /* Design: a day schedule already read is used at once, minus games that have started; past five minutes it is read again beside it. */
    if (hit && now - hit.at < 6 * 36e5) {
      if (now - hit.at >= 300000 && !hit.busy) { hit.busy = true; readDay(localDate).catch(function () { hit.busy = false; }); }
      return Object.assign({}, hit.v, { events: hit.v.events.filter(function (ev) { return ev.startTimestamp * 1000 > now; }) });
    }
    const p = readDay(localDate).catch(function (e) { if (hit) { dayCache.set(localDate, hit); if (Date.now() - hit.at < 6 * 36e5) return hit.v; } else dayCache.delete(localDate); throw e; });
    dayCache.set(localDate, { p: p }); return p;
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT readDay: owner order, do not change. */
  async function readDay(localDate) {
    const ymd = localDate.split("-").map(Number), t0 = new Date(ymd[0], ymd[1] - 1, ymd[2]).getTime();
    const utcDays = Array.from(new Set([new Date(t0).toISOString().slice(0, 10), new Date(t0 + 864e5 - 1).toISOString().slice(0, 10)]));
    const files = await Promise.all(utcDays.map(function (d) { return srGet("sport_matches/" + SR_HOCKEY_SPORT_ID + "/" + d + "/0", 120000, 18000); }));
    const leagues = new Map(), events = [], seen = new Set(), now = Date.now();
    files.forEach(function (data) {
      const cats = data && data.sport && Array.isArray(data.sport.realcategories) ? data.sport.realcategories : [];
      cats.forEach(function (c) {
        (c.tournaments || []).forEach(function (t) {
          const utid = t._utid != null ? String(t._utid) : "", name = txt(t.name), category = txt(c.name) || "International";
          if (!utid || !name || /\b(esport|e-sport|cyber|simulated|simulation|virtual|e-ice-hockey)\b/i.test(name + " " + category)) return;
          (t.matches || []).forEach(function (m) {
            if (!m || m.removed === true) return;
            const ev = srMatchToHockeyEvent(Object.assign({}, m, { time: m.time || m._dt, _tournamentName: name, _utid: utid, _seasonid: t.seasonid != null ? t.seasonid : m._seasonid }));
            if (!ev || !ev.id || seen.has(ev.id) || localDateKeyFromTimestamp(ev.startTimestamp) !== localDate) return;
            const t1 = ev.status.type;
            if (t1 !== "notstarted" || ev.startTimestamp * 1000 <= now || !(ev.homeTeam && ev.homeTeam.name && ev.awayTeam && ev.awayTeam.name)) return;
            seen.add(ev.id);
            ev.lkey = "ih_" + utid; ev.leagueName = category + " — " + name; ev.seasonId = t.seasonid != null ? String(t.seasonid) : "";
            events.push(ev);
            const L = leagues.get(utid) || { id: utid, name: name, category: category, seasonId: ev.seasonId, friendly: /friendly/i.test(name), n: 0 };
            L.n++; if (!L.seasonId && ev.seasonId) L.seasonId = ev.seasonId; leagues.set(utid, L);
          });
        });
      });
    });
    events.sort(function (a, b) { return a.startTimestamp - b.startTimestamp; });
    const v = { localDate: localDate, events: events, leagues: Array.from(leagues.values()) };
    dayCache.set(localDate, { at: Date.now(), v: v });
    return v;
  }
  /* END LOCKED INPUT */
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
