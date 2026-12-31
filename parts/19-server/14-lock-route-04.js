/* PART of new-worker.js. */
var IHS_SPORT = "sr:sport:4";
var IHS_MARKETS = ["18", "19", "20", "446", "406", "410"];
var IHS_PAGE = 100, IHS_GAP_MS = 10 * 60e3, IHS_RENEW_MS = 30 * 60e3, IHS_PAUSE0_MS = 10 * 60e3, IHS_PAUSE_MAX_MS = 30 * 60e3, IHS_PAGE_KEEP_MS = FAR_KEEP_MS, IHS_DAILY_CAP = 150;
var IHS_PREFIX = "ih-sb-snapshot/v1/", IHS_BUCKETS = 16;
/* LOCKED INPUT ihsListPath: owner order, do not change. */
function ihsListPath(page, size) { return "factsCenter/pcUpcomingEvents?sportId=" + encodeURIComponent(IHS_SPORT) + "&marketId=" + IHS_MARKETS.join(",") + "&pageSize=" + (size || IHS_PAGE) + "&pageNum=" + page; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsBlocked: owner order, do not change. */
function ihsBlocked(cat, tn) { return /simulated|\bsrl\b|virtual|e-?ice|esport|cyber/i.test(String(cat || "") + " " + String(tn || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsNum: owner order, do not change. */
function ihsNum(x) { const n = Number(x); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsMarket: owner order, do not change. */
function ihsMarket(m) {
  if (!m || m.id == null) return null;
  const outs = (Array.isArray(m.outcomes) ? m.outcomes : []).filter(function (o) { return o && o.id != null; }).map(function (o) { return { id: String(o.id), desc: String(o.desc || ""), isActive: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? 1 : 0, paid: Number(o.isActive) === 1 && ihsNum(o.odds) > 1 ? ihsNum(o.odds) : undefined }; });
  const open = Number(m.status) === 0, live = outs.filter(function (o) { return o.isActive === 1; }).length;
  return { id: String(m.id), name: String(m.name || m.desc || ""), desc: String(m.desc || m.name || ""), title: m.title != null ? String(m.title) : undefined, group: m.group != null ? String(m.group) : undefined,
    specifier: String(m.specifier || ""), status: Number(m.status) || 0, favourite: Number(m.favourite) === 1 ? 1 : 0, cbMain: Number(m.favourite) === 1, suspended: !(open && live >= 2), outcomes: outs, provider: "sportybet" };
}
/* END LOCKED INPUT */
/* Design: SportyBet's own favourite line is the main line; without one, the most balanced pair is */
/* LOCKED INPUT ihsFlagMain: owner order, do not change. */
function ihsFlagMain(raw, markets) {
  const groups = {};
  markets.forEach(function (m, i) { const k = m.id + "|" + m.specifier.replace(/(?:total|hcp)=[^|&]*/g, ""); (groups[k] = groups[k] || []).push(i); });
  Object.values(groups).forEach(function (all) {
    /* the main line is one of the open lines, as long as there is one */
    const open = all.filter(function (i) { return !markets[i].suspended; }), ix = open.length ? open : all;
    if (ix.some(function (i) { return markets[i].cbMain; })) return;
    all.forEach(function (i) { markets[i].cbMain = false; });
    let best = ix[0], gap = Infinity;
    ix.forEach(function (i) { const q = (raw[i].outcomes || []).map(function (o) { return Number(o && o.odds); }), d = q.length === 2 && q[0] > 1 && q[1] > 1 ? Math.abs(1 / q[0] - 1 / q[1]) : Infinity; if (d < gap - 1e-9) { gap = d; best = i; } });
    markets[best].cbMain = true;
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsEvent: owner order, do not change. */
function ihsEvent(e, t) {
  if (!e || !e.eventId) return { skip: "no id" };
  const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {};
  const cat = String(c.name || (t && t.categoryName) || ""), tn = String(tour.name || (t && t.name) || ""), tid = String(tour.id || (t && t.id) || "");
  if (ihsBlocked(cat, tn)) return { skip: "simulated" };
  if (Number(e.status) !== 0) return { skip: "not pre-match" };
  const raw = (Array.isArray(e.markets) ? e.markets : []).filter(function (m) { return m && m.id != null; }), markets = raw.map(ihsMarket);
  ihsFlagMain(raw, markets);
  return { ev: { eventId: String(e.eventId), homeTeamName: String(e.homeTeamName || ""), awayTeamName: String(e.awayTeamName || ""), estimateStartTime: Number(e.estimateStartTime) || 0, status: 0,
    sport: { id: IHS_SPORT, name: "Ice Hockey", category: { id: String(c.id || ""), name: cat, tournament: { id: tid, name: tn } } }, __tn: tn, __tid: tid, __tcat: cat, __tsport: "Ice Hockey", markets: markets } };
}
/* END LOCKED INPUT */
/* LOCKED INPUT ihsTours: owner order, do not change. */
function ihsTours(body) { const d = body && body.data; return Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []); }
/* END LOCKED INPUT */
/* LOCKED INPUT ihsRawCount: owner order, do not change. */
function ihsRawCount(body) { return ihsTours(body).reduce(function (s, t) { return s + (t && Array.isArray(t.events) ? t.events.length : 0); }, 0); }
/* END LOCKED INPUT */
