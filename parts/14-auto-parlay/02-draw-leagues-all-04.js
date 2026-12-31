/* PART of index.html. Inside , piece 2 of 7. */
  async function ensureFixtures(league, offset, force) {
    var ls = $("leagueSelect"); if (!ls) throw new Error("League list not found");
    var key = league + "|" + offset;
    if (!force && ctx.loadedKey === key && ctx.loadedAt === _fixtureLoadToken && ls.value === league) return; /* the main screen may have loaded another day since */
     
    if (!Array.prototype.some.call(ls.options, function (o) { return o.value === league; })) await root.ihRenderDayLeagues(offset);
    var changedLeague = ls.value !== league;
    if (changedLeague) {
      window.__ihParlaySuppressAutoload = true; ctx.quiet = (ctx.quiet || 0) + 1;
      ls.value = league;
      if (ls.value !== league) { window.__ihParlaySuppressAutoload = false; throw new Error("League not available in the list"); }
      ls.dispatchEvent(new Event("input", { bubbles: true }));
      ls.dispatchEvent(new Event("change", { bubbles: true }));
    }
    try {
      var loading = loadFixtures(offset), late = false, r = await withTimeout(loading, 20000);
      if (r === "__timeout__") { late = true; throw new Error("Match list timed out"); }
      ctx.loadedKey = key; ctx.loadedAt = _fixtureLoadToken;
    } finally {
      if (changedLeague) {
        /* a list that took too long is still loading: the page does not begin a second one beside it until it ends, for a minute at most */
        var turn = ctx.quiet = (ctx.quiet || 0) + 1, open = function () { if (ctx.quiet === turn) window.__ihParlaySuppressAutoload = false; };
        if (late) Promise.race([Promise.resolve(loading), new Promise(function (f) { setTimeout(f, 60000); })]).then(open, open); else open();
      }
    }
  }
   
  /* a game that was moved to another day goes to the list of that day and is predicted anew */
  function apToDay(g, dk) { if (g.dayKey === dk) return false; apWaitAgain(g); g.dayKey = dk; g.at = 0; return true; }
  async function discover(league, dk) {
    var off = keyToOffset(dk); if (!isFinite(off) || off < 0) return 0;
    var turn = ctx.clears, all = (await loadDay(off)).events; if (turn !== ctx.clears) return 0; /* the list was cleared while this was loading */
    var now = Date.now(), fresh = 0, found = all.filter(function (ev) { return ev.lkey === league && ev.startTimestamp * 1000 > now; }).map(function (ev) { return { value: String(ev.id), home: ev.homeTeam.name, away: ev.awayTeam.name, eventDate: new Date(ev.startTimestamp * 1000).toISOString() }; });
    found.forEach(function (f) {
      var key = league + "|" + f.value;
      if (S.games[key]) { if (f.eventDate) S.games[key].eventDate = f.eventDate; if (apToDay(S.games[key], dk)) fresh++; return; }
      S.games[key] = { key: key, league: league, leagueLabel: leagueLabel(league), value: f.value, home: f.home, away: f.away, eventDate: f.eventDate, dayKey: dk, status: "pending", at: 0 };
      fresh++;
    });
    S.run.info[league + "|" + dk] = { n: found.length, fresh: fresh, at: Date.now() };
    return found.length;
  }
   
  function setErr(g, msg) { g.status = "error"; g.err = String(msg || "failed").slice(0, 160); g.at = Date.now(); }
  


  var SV = { at: 0, rows: {}, p: null };
  function pullSaved() {
    if (SV.p || Date.now() - SV.at < 60000) return SV.p || Promise.resolve();
    SV.p = ihFetchT(bookBaseUrl() + "/ih/fast?picks=1", { cache: "no-store" }, 8000).then(function (x) { return x.json(); }).then(function (j) { if (j && j.ok && j.rows) { SV.rows = j.rows; SV.at = Date.now(); } }).catch(function () {}).then(function () { SV.p = null; });
    return SV.p;
  }
