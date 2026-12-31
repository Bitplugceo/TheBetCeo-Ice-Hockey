/* PART of index.html. Inside , piece 3 of 7. */
  var _wakeTurn = 0, _wakeP = null;
  function acquireWake() {
    if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
    if (_wakeP) return _wakeP;
    var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function (w) {
      if (_wakeP === own) _wakeP = null;
      if (turn !== _wakeTurn) { w.release(); return; }
      ctx.wake = w;
      w.addEventListener && w.addEventListener("release", function () { if (ctx.wake === w) ctx.wake = null; });
    }, function () { if (_wakeP === own) _wakeP = null; });
    return own;
  }
   
  function releaseWake() { _wakeTurn++; _wakeP = null; try { if (ctx.wake) ctx.wake.release(); } catch (e) {} ctx.wake = null; }

   
  function sigOfLines(lines) { var o = {}; Object.keys(lines || {}).forEach(function (k) { o[k] = Number(lines[k].line); }); return Object.keys(o).length ? o : null; }
