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
