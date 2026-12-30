/* PART of index.html. */

 
 
function parseGames(id) {
  const el = document.getElementById(id);
  const raw = el ? el.value.trim() : "";
  if (el) el.style.borderColor = "";
  if (!raw) return null;
   
  const parts = raw
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  if (parts.length > 10) return { err: "maximum 10 values allowed (newest first)" };
  const out = [];
   
  const _tokRe = /^\d+$/;
   
   
  for (let i = 0; i < parts.length; i++) {
    const tok = String(parts[i]).trim();
    if (!_tokRe.test(tok)) return { err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a strict number" };
    const v = Number(tok);
    if (!Number.isFinite(v) || !Number.isInteger(v)) return { err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a whole-number score" };
     
     
    if (v < 0)
      return { err: "value at position " + (i + 1) + " out of domain (" + v + ")" };
    if (v > 300) return { err: "value at position " + (i + 1) + " is too high (" + v + ")" };
    out.push(v);
  }
  return out;
}
 
function ihModelCompetitionId(root) {
  try {
    const d = root || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
    const f = d.fixtureMeta || d.fixture || d.matchMeta || d.eventMeta || {};
    const c = f.competition || f.comp || d.competition || d.comp || {};
    const id = f.competitionId || f.competitionID || f.competition_id || c.id || c.uid || c.competitionId || d.competitionId || d.competitionID || d.competition_id;
    return id == null || String(id).trim() === "" ? "" : String(id).trim();
  } catch (_e) { return ""; }
}





 
 
 

 

 
 
 

 

 
 

 

 
 
 
function displayLine(val) {
  if (val === null || val === undefined || isNaN(val) || !ihStrictFinite(val)) return "NaN";
  return Number(Number(val).toFixed(2)).toString();
}

 
 
 

 
 
/* Design: a settled handicap reads "3-1 · Test Bears covered", with the team's own name. */
/* Design: a handicap pick reads "Toronto Bears -1.5" on every screen, with the name of the team and the sign of the line */
function ihTableText(p) {
  const line = p.lineAtPick != null ? p.lineAtPick : p.line, raw = String(p.predictionText || p.pick || "NaN"), m = String(p.marketKey || "").toLowerCase() === "handicap" ? /^(HOME|AWAY|TEAM A|TEAM B)\b/i.exec(raw.trim()) : null;
  return m ? TableView.hcpPick(/^(HOME|TEAM A)$/i.test(m[1]) ? "home" : "away", p.homeTeam && p.homeTeam !== "—" && p.homeTeam !== "NaN" ? p.homeTeam : "Team A", p.awayTeam && p.awayTeam !== "—" && p.awayTeam !== "NaN" ? p.awayTeam : "Team B", line)
    : formatMarginPickForDisplay(formatTotalsPickWithLine(raw, p.marketKey, line), p.marketKey, p.homeTeam, p.awayTeam, p.line);
}
function formatPickLine(p) {
   
  if (String((p && p.marketKey) || "").toLowerCase() === "winner") {
    const pred = String((p && p.predictionText) || "").trim().toLowerCase();
    if (!pred) return "NaN";
    if (pred === "home" || pred.startsWith("home ")) return "HOME";
    if (pred === "away" || pred.startsWith("away ")) return "AWAY";
    const saved = String(p && p.side || "").toLowerCase();
    if (saved === "home" || saved === "away") return saved.toUpperCase();
    const home = String((p && p.homeTeam) || "").trim().toLowerCase();
    const away = String((p && p.awayTeam) || "").trim().toLowerCase();
    const norm = (s) => s.replace(/\s+/g, " ").trim();
    const np = norm(pred);
const fits = [ [ "HOME", norm(home) ], [ "AWAY", norm(away) ] ].filter(t => t[1]), same = fits.filter(t => t[1] === np), part = fits.filter(t => np.includes(t[1]) || t[1].includes(np));
if (same.length === 1) return same[0][0];
if (!same.length && part.length === 1) return part[0][0];
    const side = String((p && p.side) || "").toLowerCase();
    if (side === "home") return "HOME";
    if (side === "away") return "AWAY";
    return "NaN";
  }
  /* Design: the column "Line" shows a handicap from the home side, "-2.5" or "2.5"; the picked team's own line stands in the column "Pick". */
  return ihStrictFinite(p && p.line) ? displayLine(p.line) : "NaN";
}

 
 
function formatTrackedDate(iso) {
  /* a day without a time stays that day, everywhere on earth */
  const only = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso == null ? "" : iso).trim());
  if (only) { const d = new Date(Number(only[1]), Number(only[2]) - 1, Number(only[3]), 12); return d.getMonth() === Number(only[2]) - 1 && d.getDate() === Number(only[3]) ? d.getDate() + " " + IH_MON_SHORT[d.getMonth()] + " " + d.getFullYear() : "time not known"; }
  return ihFmt12DateTime(iso);  
}
 
function makeTrackedMatchupKey(pick) {
  const named = (v) => (v && v !== "—" && v !== "NaN" ? v : "");
  const home = normalizeTeamName(named(pick?.homeTeam));
  const away = normalizeTeamName(named(pick?.awayTeam));
  if (!home && !away) return "";
  return [home, away].sort().join(" vs ");
}

 
 
function computeClv(side, lineAtPick, closingLine) {
  if (lineAtPick === null || lineAtPick === undefined || lineAtPick === "" || closingLine === null || closingLine === undefined || closingLine === "") return null;  
  const lp = Number(lineAtPick);
  const cl = Number(closingLine);
  if (!Number.isFinite(lp) || !Number.isFinite(cl)) return null;
  const s = String(side || "").toLowerCase();
  const d = lp - cl;
  if (s === "under" || s === "home" || s === "team_a") return Math.round(d * 100) / 100;
  if (s === "over" || s === "away" || s === "team_b") return Math.round(-d * 100) / 100;
  return null;
}

 
 
window.computeClv = computeClv;
