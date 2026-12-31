/* PART of index.html. Inside , piece 7 of 7. */
function bindMulti() {
  rndLoad(); renderRand(); bkLoad(); renderBookings();
  if (!ctx.codesHeard && root.addEventListener) { ctx.codesHeard = true; root.addEventListener("storage", function (e) { if (!e) return; if (e.key === BK_KEY) { bkLoad(); renderBookings(); } else if (e.key === RND_KEY) { rndLoad(); renderRand(); updateMultiHint(); } }); } /* booked or cleared in another tab */
  var bw = $("apBookingsWrap");
  if (bw) bw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="bk-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all booked codes from this list? The codes stay valid on SportyBet; this only removes them from here.")) bkReset();
  });
  var sp = $("apSplitBtn"), sh = $("apShuffleBtn"), go = $("apMultiGo"), x = $("apMultiX"), mi = $("apMultiMinus"), pl = $("apMultiPlus"), inp = $("apMultiN"), rw = $("apRandWrap"), out = $("apSplitOut");
  if (sp) sp.addEventListener("click", function () { setMultiMode("split"); });
  if (sh) sh.addEventListener("click", function () { setMultiMode("rand"); });
  if (x) x.addEventListener("click", function () { if (multiMode) setMultiMode(multiMode); });
  if (mi) mi.addEventListener("click", function () { setMultiN(multiN() - 1); });
  if (pl) pl.addEventListener("click", function () { setMultiN(multiN() + 1); });
  if (inp) {
    inp.addEventListener("input", function () { inp.value = inp.value.replace(/\D/g, "").slice(0, 2); if (inp.value) setMultiN(parseInt(inp.value, 10) || 1); });
    inp.addEventListener("blur", function () { setMultiN(multiN()); });
  }
  if (go) go.addEventListener("click", function () { if (multiMode === "rand") runRandom(false); else if (multiMode === "split") runSplit(); });
  if (out) out.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-partial"]') : null; if (b) runRandom(true); });
  if (rw) rw.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="rand-clear"]') : null; if (!b) return;
    if (ctx.bookBusy || ctx.multiBusy) { root.alert("A booking is running. Clear the list when it is done."); return; }
    if (root.confirm("Clear all random codes? The games used in them become available to the next shuffle again.")) { rndReset(); var so = $("apSplitOut"); if (so) so.innerHTML = ""; }
  });
}
   
  function copyText(t, done) {
   
    function fallback() {
       
      try {
        var ta = document.createElement("textarea"), was = document.activeElement;
        ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.left = "-9999px";
        document.body.appendChild(ta); var ok = false;
        try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
        done(!!ok);
      } catch (e) { done(false); }
    }
     
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); return; }
    } catch (e) {   }
    fallback();
  }

  
