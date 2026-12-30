/* PART of index.html. Inside , piece 2 of 7. */
  var AP_FIELD = { ft: "ftMarket", p1: "p1Market", team_a: "teamAMarket", team_b: "teamBMarket", handicap: "handicapMarket" };
  function digitsId(v) { var t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, ""); return /^\d{1,12}$/.test(t) ? t : ""; }
  function legOf(p, lines, bookId) {
    var mk = String(p.marketKey || "").toLowerCase(), rec = lines && lines[AP_FIELD[mk]], ln = mk === "handicap" && fin(p.line) ? Number(p.line) : usedLine(p);
    if (!rec || !isFinite(ln) || !bookId) return null;
    var row = Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).filter(function (x) { return Math.abs(Number(x.line) - ln) < 1e-6; })[0]; if (!row || !row.specifier) return null;
    var up = String(p.displayPick || p.pick || "").toUpperCase(), s = String(p.side || "").toUpperCase(), outcome = mk === "handicap" ? (s === "TEAM_A" || s === "HOME" ? row.outcomeA : s === "TEAM_B" || s === "AWAY" ? row.outcomeB : null) : /\bOVER\b/.test(up) ? "12" : /\bUNDER\b/.test(up) ? "13" : null;
    var market = String(row.marketId || rec.marketId || "");
    return outcome && /^\d+$/.test(market) ? { eventId: "sr:match:" + bookId, marketId: market, specifier: String(row.specifier), outcomeId: String(outcome) } : null;
  }
  /* Design: every play carries the SportyBet selection it books. The line alone is enough. */
  function apAttachSportyBook(picks, meta, g) {
    if (!Array.isArray(picks)) return 0;
    var L = linesOfGame(g), lines = L && L.lines, id = L && digitsId(L.sbId) || digitsId(g && g.value) || digitsId(meta && meta.eventId) || digitsId(g && g.eventId), n = 0;
    if (!lines) {
      var stash = window.__ihLineStash || {}, best = null;
      Object.keys(stash).forEach(function (k) { var x = stash[k]; if (x && x.lines && digitsId(x.eventId) === id && Date.now() - Number(x.at) < 30 * 60000 && (!best || x.at > best.at)) best = x; });
      lines = best && best.lines;
    }
    if (!lines || !id) return 0;
    picks.forEach(function (p) { if (!p || typeof p !== "object" || p.sportyBook) return; var k = legOf(p, lines, id); if (k) { p.sportyBook = k; n++; } });
    return n;
  }
  function bestOfGame(picks, meta) {
    var ok = (Array.isArray(picks) ? picks : []).filter(isFullPlay).map(function (p) { return { p: p, s: strength(p) }; }).filter(function (x) { return isFinite(x.s); });
    if (!ok.length) return { best: null, alts: [], n: 0 };
    ok.sort(cmpPick);
    var alts = ok.map(function (x) { return candFromPick(x.p, x.s, meta); });
     
    var seen = {}, uniq = [];
     
    alts.forEach(function (c) {
      var k = String(c.marketKey || "") + "|" + String(c.pick || "") + "|" + String(c.line);
      if (seen[k]) return; seen[k] = 1; uniq.push(c);
    });
    return { n: uniq.length, best: uniq[0], alts: uniq };
  }
   
  function dirOfCand(c) {
    var m = /^(OVER|UNDER)\b/i.exec(String(c && c.pick || "").trim());
    return m ? m[1].toUpperCase() : "";
  }
   
   
   
  

  var TIER_EXPLICIT = {};
  var TIER0_RE = /preseason|(^|_)pre($|_)|summer|friendl|(^|_)u(1[5-9]|2[0-2])(?!\d)|youth|espoirs|all_indonesian|wildcard|next_generation|torneo_interligas/;
   
  function leagueTier(lk) {
    var s = String(lk || "").toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(TIER_EXPLICIT, s)) return TIER_EXPLICIT[s];
    if (TIER0_RE.test(s)) return 0;
    return 1;
  }
   
   

   
  


  function candKey(c) {
    var b = c && c.book || {};
    return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" +
      [b.eventId, b.marketId, b.specifier, b.outcomeId].map(function (x) { return String(x == null ? "" : x).trim(); }).join("|");
  }
   


   
  








  

   
   
  function pickLabel(b, g) {
    var raw = String(b && b.pick || "").trim(), t = raw, ln = b && b.line;
    var mk = String(b && b.marketKey || "").toLowerCase();
    if (g) t = t.replace(/\bTEAM A\b/gi, String(g.home || "Team A")).replace(/\bTEAM B\b/gi, String(g.away || "Team B"));
    if (ln == null || !isFinite(Number(ln))) return t;
    if (mk === "handicap") {
       
      var hasSide = !!(b && (b.side === "home" || b.side === "away"));
      var isB = hasSide ? b.side === "away" : /\bTEAM\s*B\b/i.test(raw);  
      if (!isB && g && !hasSide) {
        var home = String(g.home || "").trim().toLowerCase(), away = String(g.away || "").trim().toLowerCase(), low = t.toLowerCase();
        if (away && low.indexOf(away) >= 0 && (!home || low.indexOf(home) < 0)) isB = true;
      }
      var ownedLine = (isB ? -1 : 1) * Number(ln);
      var fmt = (ownedLine > 0 ? "+" : "") + (Object.is(ownedLine, -0) ? "0" : String(ownedLine));
      var tokens = [], re = /(?<![\w.])[+-]?\d+(?:\.\d+)?(?![\w.])/g, m;
      while ((m = re.exec(t)) !== null) if (Math.abs(Math.abs(Number(m[0])) - Math.abs(Number(ln))) < 1e-9) tokens.push({ index: m.index, token: m[0] });
      if (tokens.length) {
        var last = tokens[tokens.length - 1];
        if (last.token === fmt) return t;
        return t.slice(0, last.index) + fmt + t.slice(last.index + last.token.length);
      }
      return (t + " " + fmt).trim();
    }
    var nums = t.match(/-?\d+(?:\.\d+)?/g) || [];
    if (nums.some(function (x) { return Math.abs(Number(x) - Number(ln)) < 1e-9; })) return t;
var trail = t.match(/\s-?\d+(?:\.\d+)?$/);
if (trail) return t.slice(0, trail.index) + " " + ln;
return (t + " " + ln).trim();
}
function marketLabel(b, g) {
    var m = String(b && b.market || ""), mk = String(b && b.marketKey || "").toLowerCase(), h = (g && g.home) || "Home", a = (g && g.away) || "Away";
    if (mk === "handicap") return "FT Handicap";
    if (mk === "team_a" || mk === "h1_team_a") return (mk === "h1_team_a" ? "1H " : "") + h + " Total";
    if (mk === "team_b" || mk === "h1_team_b") return (mk === "h1_team_b" ? "1H " : "") + a + " Total";
    return m.replace(/\bTeam A\b/g, h).replace(/\bTeam B\b/g, a);
  }
   
   
   
   
   
   
   
  function sameSelection(g) {
    var ls = $("leagueSelect"), fs = $("fixtureSelect");
    return !!g && !!g.value && !!ls && !!fs && ls.value === g.league && fs.value === g.value;
  }
   
  function fmtPct(x) { return (x * 100 < 10 ? (x * 100).toFixed(1) : String(Math.round(x * 100))) + "%"; }

   
   
   
  

  /* Design: the leagues and games of a day come from the day schedule the home page uses, one read for the whole day */
  var _days = {}, _dayErr = {}; /* by day: a fault of today says nothing about tomorrow */
  function dayOf(offset) { return _days[dayKeyOf(offset)] || null; }
  async function loadDay(offset) {
    try { var v = await root.ihDayInfo(offset); _days[dayKeyOf(offset)] = v; delete _dayErr[dayKeyOf(offset)]; return v; }
    catch (e) { _dayErr[dayKeyOf(offset)] = String(e && e.message || e).slice(0, 120) || "error"; throw e; }
  }
  function leagueOptions() {
    var out = [], seen = {};
    [0, 1].forEach(function (o) { var d = dayOf(o); (d ? d.leagues : []).forEach(function (l) { var v = "ih_" + l.id; if (!seen[v]) { seen[v] = 1; out.push({ v: v, t: l.category + " — " + l.name }); } }); });
    return out;
  }
  function allSearchText() { var s = $("apLeagueSearch"); return (s && s.value) || ""; }
  function allPrefetch() { ihWarmSportyList(); loadDay(S.cfg.day).catch(function () {}); }
  function updateLeagueCount() { var l = $("apLeagueList"), el = $("apLeagueCount"); if (!l || !el) return; el.textContent = l.querySelectorAll("input").length + " shown · " + S.cfg.leagues.length + " selected"; }
  /* the letter a league stands under: a letter with an accent goes with its own letter */
  function apLetter(t) { var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c; return /^[A-Z]$/.test(c) ? c : "#"; }
  /* Design (owner's order of 30 December 2026, as in basketball): the list says how many games of a league are ready, asked by the same check that fills the table. Counted once in ten seconds, not
     at every letter typed. */
  function readyCounts(day, dk) {
    var key = dk + "|" + engineRule.tag() + "|" + SV.at, was = ctx.readyCount; if (was && was.key === key && Date.now() - was.at < 10000) return was.n;
    var n = {};
    day.events.forEach(function (ev) {
      if (!(ev.startTimestamp * 1000 > Date.now())) return;
      var g = { league: ev.lkey, value: String(ev.id), home: ev.homeTeam.name, away: ev.awayTeam.name, eventDate: new Date(ev.startTimestamp * 1000).toISOString() };
      try { if (savedResultFor(g, true) || apTrackedPicksFor(g, true)) n[ev.lkey] = (n[ev.lkey] || 0) + 1; } catch (_r) {}
    });
    ctx.readyCount = { key: key, at: Date.now(), n: n }; return n;
  }
  function drawLeaguesAll(q) {
    var list = $("apLeagueList"); if (!list) return;
    var countEl = $("apLeagueCount"), az = $("apLeagueAZ");
    q = String(q || "").toLowerCase().trim();
    var msg = function (t, extra) { list.innerHTML = '<div class="apMuted" style="padding:18px 8px">' + t + (extra || "") + "</div>"; };
    var day = dayOf(S.cfg.day), dayName = S.cfg.day === 1 ? "Tomorrow" : "Today", off = S.cfg.day;
    if (!day) {
      if (_dayErr[dayKeyOf(off)]) msg("Could not load the matches (" + esc(_dayErr[dayKeyOf(off)]) + "). ", '<button type="button" id="apLeagueRetry">Retry</button>');
      else { msg("Loading matches…"); loadDay(off).then(function () {}, function () {}).then(function () { if (S.cfg.day === off) drawLeagues(allSearchText()); }); }
      var rt = $("apLeagueRetry"); if (rt) rt.onclick = function () { delete _dayErr[dayKeyOf(off)]; drawLeagues(allSearchText()); };
      if (countEl) countEl.textContent = "0 shown · " + S.cfg.leagues.length + " selected";
      if (az) az.innerHTML = "";
      return;
    }
    var left = {}, now = Date.now(), ready = readyCounts(day, dayKeyOf(off));
    day.events.forEach(function (ev) { if (ev.startTimestamp * 1000 > now) left[ev.lkey] = (left[ev.lkey] || 0) + 1; });
    if (ctx.savedDrawn !== SV.at) pullSaved().then(function () { if (ctx.savedDrawn === SV.at) return; ctx.savedDrawn = SV.at; if ($("apLeagueModal").classList.contains("open")) drawLeagues(allSearchText()); });
    var rows = day.leagues.map(function (l) { return { v: "ih_" + l.id, t: l.category + " — " + l.name }; }).filter(function (l) { return left[l.v] && (!q || l.t.toLowerCase().indexOf(q) >= 0); });
    var collator;
    try { collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }); } catch (_e) { collator = null; }
    rows.sort(function (a, b) {
      var na = apLetter(a.t) === "#", nb = apLetter(b.t) === "#"; if (na !== nb) return na ? -1 : 1; /* numbers and signs stand together, first */
var byName = collator ? collator.compare(a.t, b.t) : (a.t.toLowerCase() < b.t.toLowerCase() ? -1 : a.t.toLowerCase() > b.t.toLowerCase() ? 1 : 0);
      if (byName) return byName;
      return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    });
    list.innerHTML = "";
    list.scrollTop = 0;
    var have = {}, last = null;
    rows.forEach(function (l) {
var letter = apLetter(l.t);
      if (letter !== last) {
        var h = document.createElement("div"); h.className = "aplh"; h.textContent = letter;
        if (!have[letter]) h.id = "apLL_" + letter; list.appendChild(h); have[letter] = 1; last = letter;
      }
      var n = left[l.v];
      var lab = document.createElement("label"), cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = l.v; cb.checked = S.cfg.leagues.indexOf(l.v) >= 0;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.t + "  ·  " + n + " game" + (n === 1 ? "" : "s") + (ready[l.v] ? "  ·  ⚡ " + ready[l.v] + " ready" : "")));
      list.appendChild(lab);
    });
    var extra = "";
    if (!rows.length) {
      extra = '<div class="apMuted" style="padding:18px 8px">' + esc(q ? "No leagues match your search for " + dayName + "." : "No ice hockey matches left " + dayName.toLowerCase() + ".") + "</div>";
    }
    if (extra) list.insertAdjacentHTML("beforeend", extra);
    if (az) {
      az.innerHTML = "";
      ((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function (L) {
        var b = document.createElement("b"); b.textContent = L; b.dataset.l = L;
        if (!have[L]) b.className = "off";
        az.appendChild(b);
      });
    }
    if (countEl) countEl.textContent = rows.length + " shown · " + S.cfg.leagues.length + " selected";
  }
   
  function leagueLabel(v) { var l = leagueOptions().filter(function (x) { return x.v === v; })[0]; return l ? l.t : v; }

   
   
   
  function hasFixture(league, value) {
    var ls = $("leagueSelect"), fs = $("fixtureSelect"); if (!ls || !fs || ls.value !== league) return false;
    return Array.prototype.some.call(fs.options, function (o) { return o.value === value; });
  }
   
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
