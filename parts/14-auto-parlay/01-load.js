/* PART of index.html. Inside , piece 1 of 7. */




 
(function (root) {
  "use strict";
  var LS_KEY = "IH_AUTOPARLAY_V1";
  var S = null;
  var ctx = { want: false, running: false, wake: null, loadedKey: "", lastErr: "", fullView: false };
  root.__apRunning = function () { return !!ctx.running; };

   
  function $(id) { return document.getElementById(id); }
   
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
   
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
   
  function fin(x) { return (typeof x === "number" && isFinite(x)) || (typeof x === "string" && x.trim() !== "" && isFinite(Number(x))); }
   
  function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }
   
  async function waitFor(fn, timeoutMs, stepMs) {
    var t0 = Date.now();
     
    for (;;) {
      var v = null; try { v = fn(); } catch (e) { v = null; }
      if (v) return true;  
      if (Date.now() - t0 > timeoutMs) return false;
      await sleep(stepMs || 150);
    }
  }
   
  function withTimeout(p, ms) { return Promise.race([Promise.resolve(p), sleep(ms).then(function () { return "__timeout__"; })]); }

   
   
  function dayKeyOf(offset) {
    if (typeof getLocalDateKey === "function") return getLocalDateKey(offset);
    var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset);
    return "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  }
   
  function keyToOffset(key) {
    var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/); if (!m) return NaN;
    var a = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0), b = new Date;
if (a.getMonth() !== Number(m[2]) - 1 || a.getDate() !== Number(m[3])) return NaN;
b.setHours(12, 0, 0, 0);
    return Math.round((a - b) / 86400000);
  }
   
  function startMs(g) {
    var v = g && g.eventDate; if (v == null || v === "") return NaN;
    var t = (typeof ihParseEventTimeMs === "function") ? ihParseEventTimeMs(v) : Date.parse(String(v));
    if (!isFinite(t)) t = Date.parse(String(v).trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, "$1T$2"));  
    return isFinite(t) ? t : NaN;
  }
   
  function hasStarted(g) { var t = startMs(g); return isFinite(t) && t <= Date.now(); }
   
  function fmtTime(g) {
    var t = startMs(g); if (!isFinite(t)) return "NaN";
    try { if (typeof ihFmt12Time === "function") return ihFmt12Time(new Date(t)); } catch (e) {}
    var d = new Date(t), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM");
  }
   

   
   
