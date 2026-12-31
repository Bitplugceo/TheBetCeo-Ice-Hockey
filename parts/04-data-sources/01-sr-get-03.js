/* PART of index.html. */
/* LOCKED INPUT srMatchToHockeyEvent: owner order, do not change. */
function srMatchToHockeyEvent(m) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
  const matchId = [m._id, m.id].find(function (value) { return value != null && String(value).trim() !== "" && !/^(undefined|null)$/i.test(String(value).trim()); });
  if (matchId == null) return null;
  const res = m.result || {}, per = m.periods || {};
  const num = function (v) { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
  const ended = srHockeyIsEnded(m), notPlayed = srHockeyNotPlayed(m);
  const text = srHockeyStatusText(m);
  const periodNo = Number(m.p) || 0;
  const live = !ended && !notPlayed && (String(m.matchstatus || "") === "live" || periodNo > 0 || /period|pause|break|intermission|overtime|penalt/.test(text));
  const scoreOf = function (k) {
    const g = function (key) { return per[key] ? num(per[key][k]) : null; };
    const p1 = g("p1"), p2 = g("p2"), p3 = g("p3");
    const ftReg = g("ft"), otRun = g("ot"), apRun = g("ap");
    let ot = null, so = null;
    if (otRun !== null && ftReg !== null) ot = Math.max(0, otRun - ftReg);
    if (apRun !== null) so = Math.max(0, apRun - (otRun !== null ? otRun : (ftReg !== null ? ftReg : 0)));
    Object.keys(per).forEach(function (key) {
      if (otRun === null && /^(ot\d+|p[4-9])$/.test(key)) { const v = g(key); if (v !== null) ot = (ot || 0) + v; }
      else if (apRun === null && /^(so|pt|pen|penalties)$/.test(key)) { const v = g(key); if (v !== null) so = v; }
    });
    let cur = num(res[k]);
    if (cur === null && per.ft) cur = num(per.ft[k]);
    const sc = { current: cur, display: cur, period1: p1, period2: p2, period3: p3 };
    if (ot !== null) sc.overtime = ot;
    if (so !== null) sc.penalties = so;
    if (p1 !== null && p2 !== null && p3 !== null) sc.normaltime = p1 + p2 + p3;
    else if (ftReg !== null && (otRun !== null || apRun !== null || String(res.period || "").toLowerCase() === "nt")) sc.normaltime = ftReg;
    return sc;
  };
  const hs = scoreOf("home"), as = scoreOf("away");
  const wentSO = hs.penalties != null || as.penalties != null || /penalt|shootout/.test(text);
  const wentOT = wentSO || hs.overtime != null || as.overtime != null || /overtime|after ot|aot|aet/.test(text);
  const periodText = /pause|break|intermission/.test(text) ? "Pause" : periodNo === 1 ? "1st period" : periodNo === 2 ? "2nd period" : periodNo === 3 ? "3rd period" : periodNo >= 4 ? "Overtime" : (m.status && m.status.name) || "";
  const type = notPlayed ? (/cancel|abandon/.test(text) || m.cancelled || m.canceled || m.abandoned ? "canceled" : "postponed") : ended ? "finished" : live ? "inprogress" : "notstarted";
  const description = ended ? (wentSO ? "Ended after penalties" : wentOT ? "Ended after overtime" : "Ended") : live ? periodText : notPlayed ? type : "Not started";
  const ti = m.timeinfo || {};
  const played = Number(ti.played);
  const plen = (Number(m.periodlength) || 20) * 60;
  let periodStart;
  if (live && Number.isFinite(played) && ti.played != null && periodNo > 0 && !/pause|break|intermission/.test(text)) {
    const elapsed = Math.max(0, played - Math.min(periodNo - 1, 3) * plen);
    periodStart = Math.floor(Date.now() / 1000 - elapsed);
  }
  const tm = function (t) {
    const teamId = [t.uid, t._id, t.id].find(function (value) { return value != null && String(value).trim() !== "" && !/^(undefined|null)$/i.test(String(value).trim()); });
    return { id: teamId == null ? "" : String(teamId), name: t.mediumname || t.name || "", shortName: t.name || "", nameCode: t.abbr || "" };
  };
  const venueRaw = m.venue || m.stadium || m.arena || {};
  const ev = {
    id: String(matchId), startTimestamp: Number(m.time && m.time.uts) || 0,
    status: { type: type, description: description, finished: ended },
    tournament: { name: m._tournamentName || "", category: { name: "", sport: { slug: "ice-hockey" } }, uniqueTournament: { id: m._utid != null ? String(m._utid) : "", name: m._tournamentName || "" } },
    homeTeam: tm(m.teams.home), awayTeam: tm(m.teams.away), homeScore: hs, awayScore: as,
    seasonId: m._seasonid != null ? String(m._seasonid) : "",
    neutral: m.neutralground === true,
    winnerSide: m.result && (m.result.winner === "home" || m.result.winner === "away") ? m.result.winner : null,
    venue: typeof venueRaw === "string" ? { name: venueRaw } : { name: venueRaw.name || venueRaw.fullName || "", stadium: { name: venueRaw.name || "" }, city: { name: (venueRaw.city && venueRaw.city.name) || venueRaw.city || "" }, country: { name: (venueRaw.country && venueRaw.country.name) || venueRaw.country || "" } },
  };
  if (periodStart) ev.time = { currentPeriodStartTimestamp: periodStart };
  return ev;
}
/* END LOCKED INPUT */

