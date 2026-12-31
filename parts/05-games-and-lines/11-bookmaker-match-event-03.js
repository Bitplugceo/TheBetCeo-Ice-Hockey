/* PART of index.html. */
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

