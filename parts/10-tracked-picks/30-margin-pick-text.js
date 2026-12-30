/* PART of index.html. */
 
 

 
 

 
 
 
 
 
 
 
 
 
 
 

 
 
function getPickSideFromText(text) {
   
  const raw = String(text || "")
    .trim()
    .toUpperCase();
  const normalized = raw.startsWith("LEAN ") ? raw.slice(5).trim() : raw;
if (/^OVER\b/.test(normalized)) return "over";
if (/^UNDER\b/.test(normalized)) return "under";
if (/^HOME\b/.test(normalized)) return "home";
if (/^AWAY\b/.test(normalized) || /^TEAM B\b/.test(normalized)) return "away";
if (/^TEAM A\b/.test(normalized)) return "home";
  return "";
}
 
const ihTidyLine = (text) => String(text).replace(/([+-]\d+(?:\.\d*?[1-9])?)\.?0+(?=\s*$)/, (m, a) => m.indexOf(".") < 0 ? m : a);
function formatMarginPickForDisplay(pickText, marketKey, homeTeamName, awayTeamName, marketLine) {
  return String(marketKey || "").toLowerCase() === "handicap" ? ihTidyLine(ihMarginPickText(pickText, marketKey, homeTeamName, awayTeamName, marketLine)) : ihMarginPickText(pickText, marketKey, homeTeamName, awayTeamName, marketLine);
}
function ihMarginPickText(pickText, marketKey, homeTeamName, awayTeamName, marketLine) {
  const mk = String(marketKey || "").toLowerCase();
  if (mk !== "winner" && mk !== "handicap") return pickText;
  const text = String(pickText || "").trim();
  const upper = text.toUpperCase();
  if (upper === "—" || upper === "–" || upper === "-") return "NaN";
  if (upper === "NO PLAY" || upper === "NAN" || !upper) return pickText;
  if (mk === "winner") {
    if (/^(?:HOME|TEAM A)\b/.test(upper)) return homeTeamName || ihSideWord("HOME") || "Home";
    if (/^(?:AWAY|TEAM B)\b/.test(upper)) return awayTeamName || ihSideWord("AWAY") || "Away";
    return pickText;
  }
  if (/^TEAM A\b/.test(upper)) return text.replace(/^TEAM A/i, homeTeamName || "Team A");
  if (/^TEAM B\b/.test(upper)) return text.replace(/^TEAM B/i, awayTeamName || "Team B");
  if (/^HOME\b/.test(upper)) return text.replace(/^HOME/i, homeTeamName || ihSideWord("HOME") || "Home");
  if (/^AWAY\b/.test(upper)) return text.replace(/^AWAY/i, awayTeamName || ihSideWord("AWAY") || "Away");
  return pickText;
}

 
function formatTotalsPickWithLine(pickText, marketKey, marketLine) {
  var mk = String(marketKey || "").trim().toLowerCase();
  var supported = /^(ft|p[1-3]|h1|h2|q[1-4]|hq|lq|team_a|team_b|h1_team_[ab]|q1_team_[ab])$/;
  if (!supported.test(mk)) return pickText;
  var text = String(pickText == null ? "" : pickText).trim();
  if (/^[—–-]$/.test(text)) return "NaN";
  if (!text || /^(NO PLAY|NAN)$/i.test(text)) return pickText;
  var line = Number(marketLine);
  if (!Number.isFinite(line) || line <= 0) return text;
  var match = text.match(/^((?:LEAN\s+)?(?:(?:TEAM\s+[AB]|HOME|AWAY)\s+)?(?:OVER|UNDER))(?:\s+[-+]?\d+(?:\.\d+)?)?(.*)$/i);
  if (!match) return text;
  var shownLine = Number.isInteger(line) ? String(line) : String(Number(line.toFixed(3)));
  return match[1] + " " + shownLine + String(match[2] || "");
}


 
 

 
 
 
 
