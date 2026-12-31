/* PART of index.html. */
    list.addEventListener("keydown", function (e) { var d = (e.key === "Enter" || e.key === " ") && e.target.closest ? e.target.closest(".iho") : null; if (d) { e.preventDefault(); d.click(); } });
    search.addEventListener("keydown", function (e) { var d = e.key === "Enter" && search.value.trim() ? list.querySelector(".iho") : null; if (d) { e.preventDefault(); d.click(); } });
    list.addEventListener("click", function (e) {
      var d = e.target.closest ? e.target.closest(".iho") : null; if (!d || d.dataset.v == null) return;
      /* LOCKED NOTE #12: chosen by the owner, see LOCKED-NOTES.md. */
      /* Design: a tap on the league that is already chosen loads its games once more. */ if (d.dataset.v || sel.value !== d.dataset.v) { sel.value = d.dataset.v; label(); sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
      label(); close();
    });
    


    var letters = [], dragging = false;
     
    function letterAtY(y) { letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }); var r = az.getBoundingClientRect(); var i = Math.floor((y - r.top) / (r.height / letters.length)); i = Math.max(0, Math.min(letters.length - 1, i)); return letters[i]; }
     
    function go(y) { var L = letterAtY(y); if (offs[L] == null) {   var i = letters.indexOf(L), k; for (k = i; k < letters.length && offs[letters[k]] == null; k++); if (k >= letters.length) for (k = i; k >= 0 && offs[letters[k]] == null; k--); L = letters[k]; } if (L && L !== lastJ) { lastJ = L; jump(L); } }
    az.addEventListener("touchstart", function (e) { var t = e.touches && e.touches[0]; if (t) { dragging = true; lastJ = ""; go(t.clientY); } }, { passive: true });
    az.addEventListener("touchmove", function (e) { var t = e.touches && e.touches[0]; if (t && dragging) go(t.clientY); }, { passive: true });
    az.addEventListener("touchend", function () { dragging = false; }, { passive: true });
    az.addEventListener("touchcancel", function () { dragging = false; }, { passive: true });
     
    if (window.PointerEvent) {
      az.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; dragging = true; lastJ = ""; try { az.setPointerCapture(e.pointerId); } catch (_e) {} go(e.clientY); }, { passive: true });
      az.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" && dragging) go(e.clientY); }, { passive: true });
      az.addEventListener("pointerup", function () { dragging = false; }, { passive: true });
      az.addEventListener("pointercancel", function () { dragging = false; }, { passive: true });
    }
    sel.addEventListener("input", label);
    sel.addEventListener("change", label);
    window.addEventListener("pageshow", label);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) label(); });
    label();
     
    btn.style.display = "flex";
    sel.style.display = "none";
    window.ihLeaguePicker = { open: open, close: close, jump: jump, refresh: label };
     
    setTimeout(label, 0);
    setTimeout(label, 250);
    setTimeout(label, 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
