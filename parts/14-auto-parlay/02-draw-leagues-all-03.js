/* PART of index.html. Inside , piece 2 of 7. */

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
   
