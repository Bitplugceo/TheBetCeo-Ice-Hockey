/* PART of index.html. */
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


