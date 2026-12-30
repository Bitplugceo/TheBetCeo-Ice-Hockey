/* PART of index.html. */

 
 

 
 

 
 

 

 




 

 
 

 
 
 
 
 

function ihLsChars() { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k == null) continue; n += k.length + String(localStorage.getItem(k) || "").length; } } catch (_e) {} return n; }
function ihFreeStorage(opts) {
  var o = opts || {}, target = o.targetChars || 1700000, before = ihLsChars();
  function done() { return ihLsChars() <= target; }
  function readJ(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_e) { return d; } }
  function writeJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_e) {} }
  function tailArr(k, n) { var a = readJ(k, null); if (Array.isArray(a) && a.length > n) writeJ(k, a.slice(-n)); }
  function trimTeamStore(maxGames) {
    if (o.skipTeamStore) return;
    var big = window.ihDurable && window.ihDurable.getBig("IH_TEAM_RESULTS_V1"), s = big ? JSON.parse(big) : readJ("IH_TEAM_RESULTS_V1", null); if (!s || !s.games) return;
    var ids = Object.keys(s.games); if (ids.length <= maxGames) return;
    ids.sort(function (a, b) { return ((s.games[a] && s.games[a].t) || 0) - ((s.games[b] && s.games[b].t) || 0); });
    ids.slice(0, ids.length - maxGames).forEach(function (id) { delete s.games[id]; });
    if (s.teams) { var used = {}; Object.keys(s.games).forEach(function (id) { var g = s.games[id]; if (g) { used[g.h] = 1; used[g.a] = 1; } }); Object.keys(s.teams).forEach(function (id) { if (!used[id]) delete s.teams[id]; }); }
    if (big && window.ihDurable && typeof window.ihDurable.setBig === "function") window.ihDurable.setBig("IH_TEAM_RESULTS_V1", JSON.stringify(s)); else writeJ("IH_TEAM_RESULTS_V1", s);
  }
  try {
     
    var keys = []; for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(function (k) { if (k && k.indexOf("IH_LEARNER_KV_") === 0) { try { localStorage.removeItem(k); } catch (_e) {} } });
    if (done()) return before - ihLsChars();
     
     
    tailArr("IH_SHADOW_BLOCKED", 150); tailArr("IH_LIVE_SNAPSHOTS", 60); tailArr("ih_engine_accuracy_log", 800);
    if (done()) return before - ihLsChars();
     
    trimTeamStore(4500); if (done()) return before - ihLsChars();
    tailArr("ih_engine_accuracy_log", 400);
    trimTeamStore(3000); if (done()) return before - ihLsChars();
    tailArr("IH_SHADOW_BLOCKED", 80); tailArr("IH_LIVE_SNAPSHOTS", 30);
    trimTeamStore(1800);
  } catch (_e) {}
  return before - ihLsChars();
}
window.ihFreeStorage = ihFreeStorage; window.ihLsChars = ihLsChars;
