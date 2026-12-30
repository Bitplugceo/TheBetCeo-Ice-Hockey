/* PART of index.html. */
 
(function () {
  if (window.ihHeavy) return;
  var owner = null, at = 0, beat = 0;
window.ihHeavy = {
    acquire: function (name) { var t = Date.now(); if (owner && owner !== name && t - at < 120000) return false; owner = name;
at = t;
clearInterval(beat);
beat = setInterval(function() { if (owner === name && Date.now() - t < 12e5) at = Date.now(); else clearInterval(beat); }, 3e4);
return true; },
    release: function (name) { if (owner === name) { owner = null; clearInterval(beat); }
},
busy: function () { return !!owner && Date.now() - at < 120000; },
    owner: function () { return owner; }
  };
  window.ihIdle = function (fn, delay) {
    setTimeout(function () {
      var run = function () { try { fn(); } catch (_e) {} };
      if (typeof requestIdleCallback === "function") { try { requestIdleCallback(run, { timeout: 10000 }); return; } catch (_e) {} }
      setTimeout(run, 0);
    }, delay || 0);
  };
/* Design: long work is cut into short pieces, so a finger is always answered at once; learning also waits while the finger moves. A hidden page and the background predictor have no finger to answer: nothing waits there. */
window.ihBreath = (function() {
var from = 0, waiting = [], line = typeof MessageChannel === "function" ? new MessageChannel : null;
if (line) line.port1.onmessage = function() { var go = waiting.shift(); if (go) go(); };
var free = function() { return window.IH_SHADOW === true || document.hidden === true; };
var turn = function() { return new Promise(function(go) { if (line) { waiting.push(go); line.port2.postMessage(0); } else setTimeout(go, 0); }); };
var breath = async function(calm) {
if (free() || !breath.due()) return;
await turn();
for (var n = 0; calm && n < 60 && !free() && Date.now() - (Number(window.__ihLastInteract) || 0) < 600; n++) await new Promise(function(go) { setTimeout(go, 250); });
from = performance.now();
};
breath.due = function() { return performance.now() - from > 8; };
return breath;
})();
  window.__ihQuietUntil = 0;
  window.__ihLastInteract = 0;
  window.ihBgOk = function () {
    try {
      if (document.hidden || window.__ihAutoParlayRunning === true) return false;
      var t = Date.now();
      if (t < window.__ihQuietUntil) return false;
      if (t - window.__ihLastInteract < 2500) return false;
    } catch (_e) {}
    return true;
  };
  function ihQuiet(ms) { window.__ihQuietUntil = Date.now() + ms; }
  function ihTouched() { window.__ihLastInteract = Date.now(); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ihQuiet(8000); });
  window.addEventListener("pageshow", function () { ihQuiet(8000); });
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, ihTouched, { passive: true }); });
  ihQuiet(6000);
})();
