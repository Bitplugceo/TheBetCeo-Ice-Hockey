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
  if (parts.length > 5) return { err: "maximum 5 values allowed (newest first)" };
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





 
 
 

 

 
 
 

 

 
 

 

 
 
 
