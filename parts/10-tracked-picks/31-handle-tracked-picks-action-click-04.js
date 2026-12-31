/* PART of index.html. */
function ihCompetitionNotPlayed(status) {
   
  try {
    var t = (status && typeof status === "object" && status.type) || status || {};
    var name = String(typeof t === "string" ? t : (t.name || t.state || "")).toUpperCase();
    var desc = String(typeof t === "object" ? (t.description || t.shortDetail || "") : "").toUpperCase();
    if (/^(now|wait)$/.test(ihNotPlayedKind(status)) && !/DELAY|INTERRUPT/i.test(name + " " + desc)) return true;
    return /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|DELAY|WALKOVER/.test(name) || /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|WALKOVER/.test(desc);
  } catch (_e) { return false; }
}

 
 
 
/* Design: A period of a running game is settled early only when the feed gave the same score of that period in two reads at least a minute apart, or at the first read when a
   later period has goals already and all period scores add up to the total. When the final is there, every early result is worked out again from it and corrected. */
const IH_EARLY_GAP_MS = 60000, IH_EARLY_SOURCES = new Set(["api_period_live", "api_period", "api_line_live"]), g_ihEarlySeen = new Map(), g_ihFinalAsked = new Map();
function ihEarlySure(eventId, marketKey, competition, at) {
  const id = String(eventId || ""), m = /^[pq]([1-3])$/.exec(String(marketKey || "").toLowerCase()), now = Number(at) || Date.now();
  const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
  if (!id || !m || comps.length < 2) return false;
  const upTo = Number(m[1]), num = (v) => (v && typeof v === "object" ? (v.value ?? v.displayValue) : v);
  const sig = ["home", "away"].map((side, i) => { const c = comps.find((x) => x && x.homeAway === side) || comps[i]; return (Array.isArray(c.linescores) ? c.linescores : []).slice(0, upTo).map(num).join(","); }).join("|");
  const _g = ihLiveGame(competition), _r = _g && _g.read(1, upTo);
  if (_r && _r.firm) return true;
  const key = id + ":" + upTo, seen = g_ihEarlySeen.get(key);
  if (!seen || seen.sig !== sig) {
    if (g_ihEarlySeen.size > 600) g_ihEarlySeen.delete(g_ihEarlySeen.keys().next().value);
    g_ihEarlySeen.set(key, { sig, at: now });
    window.Decided.again(now + IH_EARLY_GAP_MS);
    return false;
  }
  return now - seen.at >= IH_EARLY_GAP_MS;
}
function ihLiveGame(competition) {
  const cs = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
  const h = cs.find((c) => c && c.homeAway === "home") || cs[0], a = cs.find((c) => c && c.homeAway === "away") || cs[1];
  if (!h || !a || h === a) return null;
  return window.Decided.game({ part: competition.status && competition.status.period, h: h.linescores || [], a: a.linescores || [], H: h.score, A: a.score, of: 3 });
}
/* Design: the goals that count for a pick in a running game, always the smaller of the two books (total, sum of the periods): null when it can not be said for sure.
   The bets on goals count the three periods only: once overtime is played after a draw, over is true. A period that has ended is judged by isPickPeriodComplete, not here. */
function ihCountNow(pick, competition) {
  if (!pick || !competition || pick.nowOff === true || ihCompetitionNotPlayed(competition.status) || ihIsCompetitionFinalStatus(competition) || !isCompetitionLive(competition.status).live) return null;
  const mk = String(pick.marketKey || "").toLowerCase(), lg = pick.league || "";
  if (getLeagueRegulationPeriods(lg) !== 3 || !getLeagueMarketEligibility(lg, mk).playable || !ihCompetitionMatchesTrackedPick(pick, competition)) return null;
  const g = ihLiveGame(competition), part = Number(competition.status && competition.status.period) || 0;
  if (!g) return null;
  const whole = /^(ft|team_a|team_b)$/.test(mk), q = /^[pq]1(_team_[ab])?$/.test(mk);
  const r = whole ? (part > 3 ? g.read(1, 3) : g.total()) : q ? g.read(1, 1) : null;
  if (!r) return null;
  const over = whole && part > 3 && g.extra(), team = /team_([ab])$/.exec(mk);
  const cs = competition.competitors, h = cs.find((c) => c && c.homeAway === "home") || cs[0], a = cs.find((c) => c && c.homeAway === "away") || cs[1];
  /* which side is Team A: the same reading as for the final, by number, else by both names (this feed has no number beside the score) */
  const now = { competitors: [Object.assign({}, h, { homeAway: "home", score: r.h }), Object.assign({}, a, { homeAway: "away", score: r.a })] }, as = (o) => ihPeriodScorelineForPick(Object.assign({}, pick, { marketKey: "handicap" }, o), now);
  const sl = as({}) || as({ homeId: "", teamAId: "" });
  if (team && !sl) return null;
  return { n: team ? (team[1] === "a" ? sl.a : sl.b) : r.n, over, firm: over && r.firm, text: sl ? sl.text : "" };
}
function ihTotalSide(pick) {
  const s = String(pick && pick.side != null ? pick.side : "").toUpperCase();
  if (/NO[_ ]?PLAY/.test(s)) return "";
  const t = /OVER|UNDER/.test(s) ? s : typeof getPickSideFromText === "function" ? String(getPickSideFromText(pick.predictionText || pick.pick || "") || "").toUpperCase() : "";
  return /OVER/.test(t) === /UNDER/.test(t) ? "" : /OVER/.test(t) ? "OVER" : "UNDER";
}
/* Design: the line of a running game was passed, or the three periods are over because overtime is played. The score at that moment is only shown ("so far"), never learned from: the
   real number comes with the final. */
function ihSettleDecided(pick, competition) {
  const c = ihCountNow(pick, competition), key = [pick.eventId, pick.marketKey, pick.line, ihTotalSide(pick)].join("|"), D = window.Decided;
  const st = c ? D.grade(ihTotalSide(pick), pick.line, c.n, c.over) : "";
  if (!st) { if (c) D.forget(key); return false; }
  if (!c.firm && !D.sure(key, c.n > Number(pick.line) ? "past" : "over " + c.text + " " + c.n, c.n)) return false;
  if (!applyAutoSettleStatus(pick, st, c.over ? "api_period_live" : "api_line_live")) return false;
  pick.engineResultStatus = st;
  if (c.over) pick.actualScore = c.text || c.n; else pick.soFar = (c.text ? c.text : String(c.n)) + " so far";
  return true;
}
