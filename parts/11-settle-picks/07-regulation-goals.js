/* PART of index.html. */

function ihRegulationGoals(competition) {
  const comps = (competition && competition.competitors) || [];
  const [ home, away ] = ihTwoSides(comps);
  if (!home || !away) return null;
  const val = (x) => { const raw = x && typeof x === "object" ? (x.value != null ? x.value : x.displayValue) : x; const n = parseFloat(raw); return Number.isFinite(n) && n >= 0 ? n : NaN; };
  const lh = Array.isArray(home.linescores) ? home.linescores : [], la = Array.isArray(away.linescores) ? away.linescores : [];
  if (lh.length >= 3 && la.length >= 3) {
    const h = [0, 1, 2].map((i) => val(lh[i])), a = [0, 1, 2].map((i) => val(la[i]));
    if (h.every(Number.isFinite) && a.every(Number.isFinite)) return { h: h[0] + h[1] + h[2], a: a[0] + a[1] + a[2] };
  }
  const st = competition && competition.status && competition.status.type || {};
  const wentOT = /FINAL_(OT|SO)/.test(String(st.name || "")) || /overtime|penalt|shootout/i.test(String(st.description || ""));
  const fh = val(home.score), fa = val(away.score);
  if (!wentOT && Number.isFinite(fh) && Number.isFinite(fa)) return { h: fh, a: fa };
  return null;
}

function ihPeriodGoalsFromCompetition(competition) {
  const comps = (competition && competition.competitors) || [];
  const [ home, away ] = ihTwoSides(comps);
  if (!home || !away) return null;
  const getVal = (x) => { const raw = x && typeof x === "object" ? (x.value != null ? x.value : x.displayValue) : x; const n = parseFloat(raw); return Number.isFinite(n) ? n : NaN; };
  const lsH = Array.isArray(home.linescores) ? home.linescores : [], lsA = Array.isArray(away.linescores) ? away.linescores : [];
  const totals = ihPeriodTotalsFromLinescores(lsH, lsA, getVal);
  return totals ? { totals: totals, home: lsH.map(getVal), away: lsA.map(getVal) } : null;
}

function ihSettleIsH1Market(mk) {
  const k = String(mk || "").toLowerCase();
  return k === "h1" || k.startsWith("h1_");
}
 
 
/* the two teams of a game, home first; a missing word home or away is worked out from the other team */
function ihTwoSides(list) {
const l = (Array.isArray(list) ? list : []).filter(Boolean), is = (c, w) => String(c.homeAway || "").toLowerCase() === w;
const home = l.find(c => is(c, "home")) || l.find(c => !is(c, "away")), away = l.find(c => is(c, "away") && c !== home) || l.find(c => c !== home && !is(c, "home"));
return home && away ? [ home, away ] : [];
}
function ihWholeScore(v) {
const raw = v !== null && typeof v === "object" ? v.value ?? v.displayValue : v;
if (!ihStrictFinite(raw) || !/^\s*\d+(?:\.0+)?\s*$/.test(String(raw))) return NaN;
return Number.isSafeInteger(Number(raw)) ? Number(raw) : NaN;
}
function ihSettleFtPlausible(a, b) {
  return Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a + b >= 1;
}


 
 
 
/* "now": this game will never be played. "wait": it may still be played, so it is void 48 hours after its start. "": neither */
function ihNotPlayedKind(status) {
const t = status && typeof status === "object" ? status.type || status : { name: status }, words = [ t.name, t.description ].map(x => String(x || "")).join(" ");
if (/cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i.test(words + " " + String(t.shortDetail || ""))) return "now";
return /postpon|suspend|delay|interrupt/i.test(words) ? "wait" : "";
}
