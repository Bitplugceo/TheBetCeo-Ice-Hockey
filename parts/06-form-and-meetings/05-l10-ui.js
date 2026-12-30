/* PART of index.html. */
(function (root) {
  "use strict";
  var TEAM_RE = /^[ab](FT|Q[1-4])(Scored|Allowed)(Home|Away)?$/, H2H_USED = { aFTH2H: 1, bFTH2H: 1 };
  function parseCount(raw) { return raw == null ? 0 : String(raw).split(/[,;\s]+/).filter(function (x) { return /^\d+$/.test(x); }).length; }
  /* what the engine would refuse: a word, a sign, a broken number, or more numbers than it reads */
  function badCount(raw, req) { var p = String(raw == null ? "" : raw).split(/[,;\s]+/).filter(Boolean); return p.length > req || p.some(function (x) { return !/^\d+$/.test(x); }); }
  function ensureSpans(doc) {
    ["teamASection", "teamBSection", "h2hSection"].forEach(function (sid) {
      var sec = doc.getElementById(sid); if (!sec) return;
      sec.querySelectorAll("input[id], textarea[id]").forEach(function (inp) {
        var id = inp.id, h2h = sid === "h2hSection";
        if (!h2h && !TEAM_RE.test(id)) return;
        var lab = inp.parentElement && inp.parentElement.querySelector("label"); if (!lab || lab.querySelector('.last5-label-note[data-count-for="' + id + '"]')) return;
        var sp = doc.createElement("span"); sp.className = "last5-label-note"; sp.setAttribute("data-count-for", id);
        sp.setAttribute("data-required", "10"); if (h2h) sp.setAttribute("data-h2h", H2H_USED[id] ? "1" : "2");
        lab.appendChild(sp);
      });
    });
  }
  function updateLabels() {
    var doc = root.document; if (!doc || !doc.querySelectorAll) return 0;
    ensureSpans(doc);
    var nodes = doc.querySelectorAll(".last5-label-note[data-count-for]"), updated = 0;
    for (var i = 0; i < nodes.length; i++) {
      var span = nodes[i], input = doc.getElementById(span.getAttribute("data-count-for")); if (!input) continue;
      var n = parseCount(input.value), req = parseInt(span.getAttribute("data-required"), 10) || 10, h2h = span.getAttribute("data-h2h");
      var label = h2h === "1" ? (n >= 3 ? Math.min(n, req) + "/" + req + " USED" : n + " (needs 3+)") : h2h === "2" ? Math.min(n, req) + "/" + req : badCount(input.value, req) ? n + "/" + req + " CHECK THE NUMBERS" : n >= req ? req + "/" + req + " VERIFIED" : n + "/" + req + " INCOMPLETE";
      /* Design: a box never calls the games of an earlier season verified: it says how many are of this one */
      /* LOCKED NOTE #14: chosen by the owner, see LOCKED-NOTES.md. */
      var own = !h2h && root.GamesUsed && !badCount(input.value, req) && root.GamesUsed.label(input.id, n, req); if (own) label = own;
      var short = !own && !h2h && n > 0 && n < req && !badCount(input.value, req);
      if (span.textContent !== label) { if (short) span.innerHTML = '<span class="l10-count-short">' + n + "</span>/" + req + " INCOMPLETE"; else span.textContent = label; updated++; }
    }
    return updated;
  }
  function updateAll() { try { updateLabels(); } catch (_e) {} }
  root.ihUpdateSampleCountLabels = updateLabels;
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("input", updateAll, true);
    root.document.addEventListener("change", updateAll, true);
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", updateAll); else updateAll();
    var _lbN = 0;
    setInterval(function () { if (!root.document.hidden && (_lbN++ % 10 === 0 || Date.now() - (Number(root.__ihLastInteract) || 0) < 18e4)) updateAll(); }, 1500);
  }
})(typeof window !== "undefined" ? window : globalThis);
