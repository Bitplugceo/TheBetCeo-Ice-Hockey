/* PART of index.html. Inside , piece 2 of 2. */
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
