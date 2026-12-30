/* PART of index.html. */

/* LOCKED INPUT ihBookmakerMatchEvent: owner order, do not change. */
function ihBookmakerMatchEvent(events, home, away, startMs, opts) {
  opts = opts || {};
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("IH_SPORTY_BET_MATCHES") || "{}"); } catch (_e) {}
  if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
  var memKey = ihNormTeam(home).join(" ") + "|" + ihNormTeam(away).join(" ");
  var league = String(opts.league || (typeof ihCurLeague === "function" ? ihCurLeague() : document.getElementById("leagueSelect")?.value) || "").toLowerCase().trim();
  var leagueSelect = document.getElementById("leagueSelect");
  var leagueOption = leagueSelect ? (opts.league ? Array.prototype.find.call(leagueSelect.options, function(o) { return String(o.value).toLowerCase() === league; }) : leagueSelect.options[leagueSelect.selectedIndex]) : null;
  var leagueLabel = leagueOption ? String(leagueOption.textContent || "") : "";
  var selectedCompetitionText = (league + " " + leagueLabel).toLowerCase();
  var isNCAACompetition = /\bncaa\b|usa_ncaa|college_hockey/.test(selectedCompetitionText);
  var selectedWomensNCAA = /\b(women|women's|womens|ladies|female|girls|ncaaw)\b/.test(selectedCompetitionText);
   
  function wrongLeagueGender(e) {
    var competitionText = [e && e.__tn, e && e.__tcat, e && e.tournamentName, e && e.competitionName,
      e && e.leagueName, e && e.categoryName, e && e.sportName].filter(Boolean).join(" ").toLowerCase();
    var womenLabelled = /\b(women|women's|womens|ladies|female|girls|ncaaw)\b/.test(competitionText);
    var menLabelled = /\b(men|men's|mens|male|ncaam)\b/.test(competitionText);
    if (isNCAACompetition && !selectedWomensNCAA && womenLabelled) return true;
     
    var _wn = function (n) { return ihNormTeam(n).some(function (w) { return /^(w|women|womens|ladies|fem|femenino|feminin|feminine)$/.test(w); }); };
    if (isNCAACompetition && !selectedWomensNCAA && (_wn(e && e.homeTeamName) || _wn(e && e.awayTeamName)) && !(_wn(home) || _wn(away))) return true;
    if (isNCAACompetition && selectedWomensNCAA && menLabelled && !womenLabelled) return true;
    return false;
  }
   
  if (opts.srMatchId) {
    var want = String(opts.srMatchId).replace(/^sr:match:/, "");
    var byId = (events || []).filter(function (e) { return String(e.eventId || "").replace(/^sr:match:/, "") === want; })[0];
    var idTs = Number(byId && byId.estimateStartTime) || 0;
    if (byId && !wrongLeagueGender(byId) && (!startMs || (idTs > 0 && Math.abs(idTs - startMs) <= 2 * 3600000)))
      return { event: byId, score: 2, memKey: memKey, top: [{ event: byId, score: 2 }], how: "id", exactFixtureId: true };
  }
   
  function scoreAll() {
    var out = [];
     
    (events || []).forEach(function (e) {
      var t = Number(e && e.estimateStartTime) || 0;
      if (wrongLeagueGender(e)) return;
      

      var dt = NaN;
      if (startMs) {
        if (!(t > 0) || !Number.isFinite(t)) return;
        dt = Math.abs(t - startMs);
        if (dt > 2 * 3600000) return;
      }
      var sh = ihBookmakerNameScore2(home, e.homeTeamName), sa = ihBookmakerNameScore2(away, e.awayTeamName);
      var xh = ihBookmakerNameScore2(home, e.awayTeamName), xa = ihBookmakerNameScore2(away, e.homeTeamName);
      var sc = Math.min(sh, sa) * 0.8 + (sh + sa) / 2 * 0.2;
      var sx = (Math.min(xh, xa) * 0.8 + (xh + xa) / 2 * 0.2) * 0.95;  
      var swapped = sx > sc && !!(startMs && t); if (swapped) sc = sx;
      if (Math.min(swapped ? xh : sh, swapped ? xa : sa) < 0.3) sc = Math.min(sc, 0.3);  
      sc += ihBookmakerLeagueBoost(e, league);
       
      if (startMs && Number.isFinite(dt)) sc += Math.max(0, 0.20 - (dt / (2 * 3600000)) * 0.20);
       
      if (mem[memKey] && mem[memKey].home === e.homeTeamId && mem[memKey].away === e.awayTeamId) sc += startMs ? 0.02 : 0.08;
      if (sc > 0) out.push({ event: e, score: sc, swapped: swapped, kickoffDeltaMs: Number.isFinite(dt) ? dt : null });
    });
    return out.sort(function (x, y) { return y.score - x.score; });
  }
  var need = startMs ? 0.5 : 0.55;
  var scored = scoreAll(), ok = scored.filter(function (x) { return x.score >= need; }), how = startMs ? "±2h + competition" : "today/tomorrow";
   
  if (!ok.length) return null;
  var r = { event: ok[0].event, score: ok[0].score, memKey: memKey, top: ok.slice(0, 3).map(function (x) { return { event: x.event, score: x.score }; }), how: how, swapped: ok[0].swapped };
  if (ok.length > 1 && ok[0].score < 1.5 && ok[0].score - ok[1].score < 0.1) r.ambiguous = true;
  return r;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerOutcomeIds: owner order, do not change. */
function ihBookmakerOutcomeIds(m) {
  var out = { over: null, under: null };
  ((m && (m.outcomes || m.outcomeList || m.selections)) || []).forEach(function (o) {
    if (!o || typeof o !== "object" || o.id == null) return;
    var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id);
    var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : (id === "12" ? "over" : id === "13" ? "under" : "");
    if (side) out[side] = id;
  });
  return out;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerOutcomeSide: owner order, do not change. */
function ihBookmakerOutcomeSide(o, home, away) {
  var label = String(o && (o.desc || o.description || o.name || o.label) || "").toLowerCase(), id = String(o && o.id != null ? o.id : "");
  var hw = /\bhome\b|\bhost\b/.test(label), aw = /\baway\b|\bvisitor\b|\bguest\b/.test(label);
  if (hw && !aw) return "home";
  if (aw && !hw) return "away";
  var nh = ihBookmakerNameIn(label, home), na = ihBookmakerNameIn(label, away);
  if (nh && !na) return "home";
  if (na && !nh) return "away";
  if (id === "1714" || id === "4" || id === "1") return "home";
  if (id === "1715" || id === "5" || id === "2") return "away";
  return "";
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerSideIds: owner order, do not change. */
function ihBookmakerSideIds(m, home, away) {
  var out = { home: null, away: null }, seen = { home: 0, away: 0 };
  ((m && (m.outcomes || m.outcomeList || m.selections)) || []).forEach(function (o) {
    if (!o || typeof o !== "object" || o.id == null) return;
    var side = ihBookmakerOutcomeSide(o, home, away); if (!side) return;
    seen[side]++; out[side] = String(o.id);
  });
  if (seen.home !== 1) out.home = null;
  if (seen.away !== 1) out.away = null;
  return out;
}
/* END LOCKED INPUT */

/* Design: the main line of a market is the one the worker marks (the most balanced pair, or SportyBet's own favourite).
   Without a mark it is the middle listed line, open lines before suspended ones. Prices are never read on the page. */
function ihMainRow(rows) {
  var marked = rows.filter(function (x) { return x.main; });
  var open = (marked.length ? marked : rows).filter(function (x) { return x.open; });
  var list = (open.length ? open : marked.length ? marked : rows).slice().sort(function (a, b) { return a.line - b.line || String(a.specifier).localeCompare(String(b.specifier)); });
  return list.length ? list[Math.floor((list.length - 1) / 2)] : null;
}
function ihMarketOpen(m) { return m.suspended !== true && (m.status == null || Number(m.status) === 0); }

/* LOCKED INPUT ihBookmakerPickLine: owner order, do not change. */
function ihBookmakerPickLine(markets, id, wantLine) {
  var rows = (markets || []).map(function (m) {
    var mt = m && String(m.id) === String(id) ? /total=(-?[\d.]+)/.exec(String(m.specifier || "")) : null, line = mt ? Number(mt[1]) : NaN;
    return Number.isFinite(line) ? { line: line, specifier: String(m.specifier || ""), main: m.cbMain === true, open: ihMarketOpen(m), m: m } : null;
  }).filter(function (x) { return x && (!Number.isFinite(wantLine) || x.line === wantLine); });
  var x = ihMainRow(rows);
  return x ? { line: x.line, specifier: x.specifier, suspended: !x.open, mid: String(x.m._rid != null ? x.m._rid : x.m.id), oids: ihBookmakerOutcomeIds(x.m) } : null;
}
/* END LOCKED INPUT */





/* LOCKED INPUT ihBookmakerFieldAllowedForLeague: owner order, do not change. */
function ihBookmakerFieldAllowedForLeague(fieldId, league) {
  return true;
}
/* END LOCKED INPUT */


/* LOCKED INPUT ihBookmakerNameIn: owner order, do not change. */
function ihBookmakerNameIn(d, name) {
  var n = String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (n.length < 3) return false;
  var esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z0-9])" + esc + "([^a-z0-9]|$)").test(String(d || "").toLowerCase());
}
/* END LOCKED INPUT */


/* LOCKED INPUT ihBookmakerDescMatch: owner order, do not change. */
function ihBookmakerDescMatch(m, kind, home, away) {
  var d = String((m && (m.desc || m.name)) || "").toLowerCase();
  if ((/^q[1-4]$/.test(kind) || kind === "hq" || kind === "lq") && (ihBookmakerNameIn(d, home) || ihBookmakerNameIn(d, away))) return false;  
  if (kind === "q1a" || kind === "q1b") {
    var dqTeam = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
    if (!/(?:1st|first) period|period\s*1|\bp1\b/.test(dqTeam) || !/(over\/under|total|o\/u)/.test(dqTeam) || /handicap|spread|odd|even|exact|race|margin|winner|highest|lowest|which|1x2/.test(dqTeam)) return false;
    var hasHome = /\bhome\b|\bhome team\b/.test(dqTeam) || ihBookmakerNameIn(dqTeam, home);
    var hasAway = /\baway\b|\baway team\b/.test(dqTeam) || ihBookmakerNameIn(dqTeam, away);
    return kind === "q1a" ? hasHome && !hasAway : hasAway && !hasHome;
  }
   
  if (kind === "q4") {  /* the goals of overtime alone: the words say overtime and total, and name no period and no whole game */
    return /\bovertime\b|\bot\b|\bextra time\b/.test(d) && /over\/under|total|o\/u/.test(d) && !/incl|excl|regul|full|match|game|1st|2nd|3rd|first|second|third|period\s*[1-3]|\bp[1-3]\b|quarter|handicap|spread|odd|even|exact|race|margin|winner|1x2|\bhome\b|\baway\b|\bteam\b/.test(d);
  }
  if (/^q[1-3]$/.test(kind)) {  
    var _dq = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
    var _mq = /^(?:(1st|first|2nd|second|3rd|third)\s+period|period\s+([1-3])|p([1-3]))\s*[-:]?\s*(?:over\/under|total|o\/u|total goals)$/.exec(_dq);
    if (!_mq) return false;
    var _ordMap = { "1st": "1", "first": "1", "2nd": "2", "second": "2", "3rd": "3", "third": "3" };
    return (_ordMap[_mq[1]] || _mq[2] || _mq[3]) === kind.charAt(1);
  }
   
  if (kind === "h2") {
    if (!d || !/(over\/under|total|o\/u)/.test(d) || /1st period|first period|\bp1\b|quarter|handicap|odd|even|exact|race|margin/.test(d)) return false;
    return /2nd period|second period|\bp2\b|3rd period|third period|\bp3\b|\bot\b|overtime/.test(d) && !/\bhome\b|\baway\b|\bteam\b/.test(d) && !ihBookmakerNameIn(d, home) && !ihBookmakerNameIn(d, away);
  }
  if (kind === "hq" || kind === "lq") {  
    if (!d || !/(over\/under|total|o\/u)/.test(d) || /odd|even|exact|race|margin|handicap|1x2|which|winner|\bhome\b|\baway\b|\bteam\b/.test(d)) return false;
    return kind === "hq" ? /(highest|most)\s+scoring\s+period/.test(d) : /(lowest|least|fewest)\s+scoring\s+period/.test(d);
  }
  if (!d || !/(over\/under|total|o\/u)/.test(d) || /quarter|1st period|first period|2nd period|second period|3rd period|third period|\bp1\b|\bp2\b|\bp3\b|\bot\b|overtime|handicap|odd|even|exact|race|margin/.test(d)) return false;
  var h1 = /1st period|first period|\bp1\b/.test(d);
  var hn = String(home || "").toLowerCase(), an = String(away || "").toLowerCase();
  var isHome = /\bhome\b/.test(d) || (hn && d.indexOf(hn) >= 0);
  var isAway = /\baway\b/.test(d) || (an && d.indexOf(an) >= 0);
  if (kind === "ft") return !h1 && !isHome && !isAway;
  if (kind === "h1") return h1 && !isHome && !isAway;
  if (kind === "a") return !h1 && isHome && !isAway;
  if (kind === "b") return !h1 && isAway && !isHome;
  if (kind === "h1a") return h1 && isHome && !isAway;
  if (kind === "h1b") return h1 && isAway && !isHome;
  return false;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerHandicapLadder: owner order, do not change. */
function ihBookmakerHandicapLadder(markets, home, away) {
  var out = [];
  (markets || []).forEach(function (m) {
    if (!m) return;
    var d = String(m.desc || m.name || m.description || "").toLowerCase().replace(/[\u2013\u2014]/g, "-");
    if (!/(handicap|spread)/.test(d)) return;
    if (/1st period|first period|2nd period|second period|3rd period|third period|\bp1\b|\bp2\b|\bp3\b|\bot\b|overtime|quarter/.test(d)) return;
    var spec = String(m.specifier || "");
    var mt = /(?:^|[|;&,\s])(?:hcp|handicap|spread)=([+-]?\d+(?:\.\d+)?)(?=$|[|;&,\s])/i.exec(spec);
    var line = mt ? Number(mt[1]) : NaN;
    if (!Number.isFinite(line)) {
      var md = /(?:home|host)\s*(?:handicap|spread)?\s*[:=]?\s*([+-]\d+(?:\.\d+)?)/i.exec(d);
      if (md) line = Number(md[1]);
    }
    if (!Number.isFinite(line) || Math.abs(line) > 50) return;
    out.push({ line: line, main: m.cbMain === true, open: ihMarketOpen(m), specifier: spec, mid: String(m._rid != null ? m._rid : m.id), hids: ihBookmakerSideIds(m, home, away) });
  });
  return out;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerResolveHandicapLine: owner order, do not change. */
function ihBookmakerResolveHandicapLine(markets, home, away, wantLine) {
  var x = ihMainRow(ihBookmakerHandicapLadder(markets, home, away).filter(function (c) { return !Number.isFinite(wantLine) || Math.abs(c.line - wantLine) < 1e-9; }));
  return x ? { line: x.line, specifier: x.specifier, suspended: !x.open, mid: x.mid, hids: x.hids } : null;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerResolveField: owner order, do not change. */
function ihBookmakerResolveField(markets, f, home, away, want, ctx) {
  var kind = IH_SPORTY_BET_KINDS[f[0]], isQx = String(f[0]).indexOf("__qx_") === 0;
   
  if (!isQx && !IH_SPORTY_BET_LEGACY_FALLBACK) {  
    var r0 = Number.isFinite(want) ? ihBookmakerPickLine(markets, f[0], want) : null;
    return r0 || ihBookmakerPickLine(markets, f[0]);
  }
  var wants = Number.isFinite(want) ? [want, undefined] : [undefined];
   
  for (var wi = 0; wi < wants.length; wi++) {
    var w = wants[wi], r = null;

    var ids = isQx ? (IH_SPORTY_BET_QX_IDS[kind] || []) : [f[0]];
    ids.forEach(function (id) { if (!r) r = ihBookmakerPickLine(markets, String(id), w); });
    if (!r) (IH_SPORTY_BET_ALT_IDS[f[0]] || []).forEach(function (alt) { if (!r) r = ihBookmakerPickLine(markets.filter(function (m) { return !(m.desc || m.name) || ihBookmakerDescMatch(m, kind, home, away); }), alt, w); });
     
    if (!r) {
      var byDesc = markets.filter(function (m) { return ihBookmakerDescMatch(m, kind, home, away); }).map(function (m) { return Object.assign({}, m, { id: "__desc_" + f[0], _rid: m._rid != null ? m._rid : m.id }); });
      r = ihBookmakerPickLine(byDesc, "__desc_" + f[0], w);
    }
    if (r) return r;
  }
  return null;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerParseEvent: owner order, do not change. */
function ihBookmakerParseEvent(data) {
  var out = {}; var markets = data && data.markets || [];
  var home = data && data.homeTeamName, away = data && data.awayTeamName;
  var _ctx = {};
   
  IH_SPORTY_BET_FIELDS.forEach(function (f) {
    var _leagueForSporty = document.getElementById("leagueSelect")?.value || "";
    if (!ihBookmakerFieldAllowedForLeague(f[1], _leagueForSporty)) return;
    var r = ihBookmakerResolveField(markets, f, home, away, NaN, _ctx);
    if (r) { out[f[2]] = { field: f, r: r }; if (f[2] === "FT total") _ctx.ft = Number(r.line); }
  });
  return out;
}
/* END LOCKED INPUT */


/* LOCKED INPUT ihBookmakerEngineSidesReversed: owner order, do not change. */
function ihBookmakerEngineSidesReversed(sportyHome, sportyAway, engineA, engineB, hint) {
  var direct = ihStrictTeamNameMatch(engineA, sportyHome) && ihStrictTeamNameMatch(engineB, sportyAway);
  var reverse = ihStrictTeamNameMatch(engineA, sportyAway) && ihStrictTeamNameMatch(engineB, sportyHome);
  if (reverse && !direct) return true;
  if (direct && !reverse) return false;
  var d1 = ihBookmakerNameScore2(engineA, sportyHome), d2 = ihBookmakerNameScore2(engineB, sportyAway);
  var r1 = ihBookmakerNameScore2(engineA, sportyAway), r2 = ihBookmakerNameScore2(engineB, sportyHome);
  var directScore = Math.min(d1, d2), reverseScore = Math.min(r1, r2);
  if (reverseScore >= 0.70 && reverseScore > directScore + 0.03) return true;
  if (directScore >= 0.70 && directScore > reverseScore + 0.03) return false;
  return hint === true;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerSwapTeamField: owner order, do not change. */
function ihBookmakerSwapTeamField(field) {
  if (!field) return field;
  var pairs = {
    "227": ["228", "teamBMarket"], "228": ["227", "teamAMarket"],
    "__qx_q1a": ["__qx_q1b", "teamBQ1Market"], "__qx_q1b": ["__qx_q1a", "teamAQ1Market"]
  };
  var pair = pairs[String(field[0])];
  return pair ? [pair[0], pair[1], field[2]] : field;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerSwapParsedTeamFields: owner order, do not change. */
function ihBookmakerSwapParsedTeamFields(parsed) {
  Object.keys(parsed || {}).forEach(function (name) {
    var item = parsed[name];
    if (item && item.field) item.field = ihBookmakerSwapTeamField(item.field);
  });
  return parsed;
}
/* END LOCKED INPUT */

























