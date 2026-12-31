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
   


   
  








  
