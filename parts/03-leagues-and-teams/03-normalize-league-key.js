/* PART of index.html. */
 

 
 
 
 
 
 

 
 
 
 
 

 
 
 




 
 


 
 
 
 
function isAutoFetchLeague(league) {
  return /^ih_/.test(String(league || "").trim());
}


 
 

 
 

 
 
 
 

 
 



 
 

 
 
 
 

 
 
 

 
 
 

 
 
 
 

 
 
 
 
 

 
 
 
 
 
 

 
 
 
 
 

 
 
 
 
 
 
 

 
 
 
function normalizeLeagueKey(league) {
  const raw = String(league == null ? "" : league).trim().toLowerCase();
  if (!raw) return "";
const _k = raw.replace(/[łßøđæœı]/g, c => ({ "ł": "l", "ß": "ss", "ø": "o", "đ": "d", "æ": "ae", "œ": "oe", "ı": "i" })[c]).normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return _k;
}
