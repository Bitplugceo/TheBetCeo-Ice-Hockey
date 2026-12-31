/* PART of index.html. */
function escapeHtml(str) {
   
  return String(str ?? "").replace(/[&<>"']/g, (ch) => {
    if (ch === "&") return "&amp;";
    if (ch === "<") return "&lt;";
    if (ch === ">") return "&gt;";
    if (ch === '"') return "&quot;";
    return "&#39;";
  });
}
 
function safeText(str) {
  return escapeHtml(str);
}

 
 
/* Design: a team name is worked out once and then remembered; the same few hundred names are asked for thousands of times. */
function normalizeTeamName(name) {
  const memo = normalizeTeamName.memo || (normalizeTeamName.memo = new Map()), raw = String(name || ""), known = memo.get(raw);
  if (known !== undefined) return known;
  const out = String(name || "").toLowerCase().replace(/[øæœßłđðþı]/g, c => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, " ")
.replace(/\ba&m\b/g, "a and m")
    .replace(/[.''()<>&"]/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
  if (memo.size > 5000) memo.clear();
  memo.set(raw, out);
  return out;
}
