/* PART of index.html. */

 
 
 

 
 

 

 
 
 

 
 
 

 
 

 

 
 
 
var IH_TEAM_ALIASES = { "utd": "united", "st": "saint", "intl": "international", "munich": "munchen", "muenchen": "munchen", "cologne": "koln", "koeln": "koln", "nuremberg": "nurnberg", "gothenburg": "goteborg", "helsingfors": "helsinki" };
 
 
var IH_TEAM_PHRASES = [];

 
 
function ihNormTeam(s) {
  s = String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9 ]+/g, " ");
  var stop = { fc: 1, hc: 1, ihc: 1, hk: 1, ik: 1, sc: 1, sk: 1, ac: 1, sv: 1, tsv: 1, cd: 1, ud: 1, club: 1, the: 1, de: 1, team: 1 };
  s = " " + s.split(/\s+/).filter(Boolean).map(function (w) { return IH_TEAM_ALIASES[w] || w; }).join(" ") + " ";
  IH_TEAM_PHRASES.forEach(function (ph) { s = s.split(" " + ph[0] + " ").join(" " + ph[1] + " "); });
  return s.split(" ").filter(function (w) { return w && !stop[w]; });
}
 
function ihNameScore(a, b) {
var A = Array.from(new Set(ihNormTeam(a))), B = Array.from(new Set(ihNormTeam(b)));
if (!A.length || !B.length) return 0;
var hit = 0; A.forEach(function (w) { if (B.some(function (x) { return x === w || (w.length >= 4 && x.length >= 4 && (x.indexOf(w) === 0 || w.indexOf(x) === 0)); })) hit++; });
  return Math.min(1, hit >= 2 ? hit / Math.min(A.length, B.length) : hit / Math.max(A.length, B.length));
}

 
 


 
 
 
 

 
 

 
function ihStrictTeamNameMatch(a, b) {
  var A = ihNormTeam(a), B = ihNormTeam(b);
if (!A.length || !B.length) return false;
var women = function (w, i, all) { return /^(women|womens|woman|fem|femenino|feminin|feminine|ladies)$/.test(w) || w === "w" && i > 0 && i === all.length - 1 ? "women" : w; };
A = A.map(women); B = B.map(women);
  var qual = /^(women|womens|woman|w|fem|femenino|feminin|feminine|ladies|u[1-3][0-9]|ii|iii|b|castilla|filial|reserve|reserves|youth|junior|juniors|academy)$/;
  var qA = A.filter(function (w) { return qual.test(w); }).sort().join(","), qB = B.filter(function (w) { return qual.test(w); }).sort().join(",");
  if (qA !== qB) return false;
  if (A.join("") === B.join("")) return true;
  if (ihNameScore(a, b) < .85 && ihBookmakerNameScore2(A.join(" "), B.join(" ")) < .85) return false;
  var restA = A.slice(1), restB = B.slice(1);
   
  if (A[0] === B[0] && restA.length && restB.length) {
    var sub = function (x, y) { return x.every(function (w) { return y.indexOf(w) >= 0; }); };
    if (!sub(restA, restB) && !sub(restB, restA)) return false;
  }
  return true;
}
