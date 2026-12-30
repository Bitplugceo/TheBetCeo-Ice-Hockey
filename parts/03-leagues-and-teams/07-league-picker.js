/* PART of index.html. */

 
 



(function () {
   
  function init() {
    var sel = document.getElementById("leagueSelect");
    if (!sel) { setTimeout(init, 60); return; }
    var existingBtn = document.getElementById("ihLeaguePickBtn");
    if (existingBtn) {
      var existingValue = String(sel.value || "");
      var existingOpt = existingValue ? Array.prototype.find.call(sel.options, function (o) { return o.value === existingValue; }) : null;
      existingBtn.textContent = String(existingOpt ? (existingOpt.textContent || existingOpt.label || "") : "- Select League -").trim() || "- Select League -";
      existingBtn.style.display = "flex";
      return;
    }
    var btn = document.createElement("button"); btn.type = "button"; btn.id = "ihLeaguePickBtn"; btn.className = sel.className || "league-box";  
    btn.textContent = "- Select League -";  
    btn.setAttribute("aria-haspopup", "dialog");
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    var modal = document.createElement("div"); modal.id = "ihLeagueModal"; modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "Choose a league"); modal.setAttribute("role", "dialog");
    modal.innerHTML = '<div id="ihLeagueSheet"><div id="ihLeagueHead"><input id="ihLeagueSearch" type="search" placeholder="Search league or country" autocomplete="off"><button type="button" id="ihLeagueClose">Close</button></div><div id="ihLeagueBody"><div id="ihLeagueList"></div><div id="ihLeagueAZ" aria-hidden="true"></div></div></div>';
    document.body.appendChild(modal);
    var list = modal.querySelector("#ihLeagueList"), az = modal.querySelector("#ihLeagueAZ"), search = modal.querySelector("#ihLeagueSearch");
     
    function opts() { return Array.prototype.filter.call(sel.options, function (o) { return o.value; }); }
     
    function letterOf(t) { var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c; return /[A-Z]/.test(c) ? c : "#"; }
     
    function label() {
       
      var value = String(sel.value || "");
      var o = value ? Array.prototype.find.call(sel.options, function (opt) { return opt.value === value; }) : null;
      var text = o ? String(o.textContent || o.label || "").trim() : "- Select League -";
      if (!text) text = "- Select League -";
      btn.textContent = "";
      var sp = document.createElement("span");
      sp.textContent = text || "- Select League -";
            var c = document.createElement("span"); c.className = "ihcar"; c.textContent = "▾";
      btn.appendChild(sp); btn.appendChild(c);
      btn.setAttribute("data-selected-league", value);
      btn.setAttribute("aria-label", text);
    }
     
    function render(q) {
      q = String(q || "").toLowerCase().trim(); list.innerHTML = ""; var have = {}, last = null;
       
      opts().sort(function (a, b) { return (letterOf(a.textContent) === "#" ? 0 : 1) - (letterOf(b.textContent) === "#" ? 0 : 1) || String(a.textContent).localeCompare(String(b.textContent)); }).forEach(function (o) {
        var t = o.textContent; if (q && t.toLowerCase().indexOf(q) < 0 && o.value.indexOf(q) < 0) return;
        var L = letterOf(t);
        if (L !== last) { var h = document.createElement("div"); h.className = "ihh"; h.textContent = L; if (!have[L]) h.id = "ihLL_" + L; list.appendChild(h); have[L] = 1; last = L; }
        var d = document.createElement("div"); d.className = "iho" + (o.value === sel.value ? " sel" : ""); d.textContent = t; d.dataset.v = o.value;
d.tabIndex = 0;
d.setAttribute("role", "button");
if (o.value === sel.value) d.setAttribute("aria-current", "true");
list.appendChild(d);
      });
      if (!list.children.length) { var nn = document.createElement("div"); nn.className = "iho"; nn.style.cssText = "color:#777;cursor:default;white-space:normal"; nn.textContent = q ? "No league matches your search" : (typeof window.__ihLeagueNote === "string" ? window.__ihLeagueNote || "No leagues with matches on this day. Try Tomorrow." : "Reading the leagues…"); list.appendChild(nn); }
      offs = {};
      az.innerHTML = "";
      ((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function (L) { var b = document.createElement("b"); b.textContent = L; b.dataset.l = L; if (!have[L]) b.className = "off"; az.appendChild(b); });
    }
    var offs = {}, lastJ = "";
     
    function measure() { var keep = list.scrollTop; list.scrollTop = 0; offs = {}; Array.prototype.forEach.call(list.querySelectorAll(".ihh"), function (h) { offs[h.textContent] = h.offsetTop; }); list.scrollTop = keep; }
     
    function jump(L) { if (offs[L] == null) measure(); var y = offs[L]; if (y != null) list.scrollTop = y; }  
     
    var lastV = sel.value, labelPollTimer = null;
    function startLabelPolling() {
      if (labelPollTimer !== null) return;
      labelPollTimer = setInterval(function () { if (!document.hidden && sel.value !== lastV) { lastV = sel.value; label(); } }, 700);
    }
startLabelPolling(); /* for good: the league can change while the window is closed */
     
     
    var back = null; /* the window takes the keyboard when it opens and gives it back when it closes; the search box is not chosen, or a phone would open its keys */
    function open() { back = document.activeElement; search.value = "";
render("");
modal.classList.add("open");
measure();
label(); var s = list.querySelector(".iho.sel"); if (s) list.scrollTop = s.offsetTop - 80; modal.querySelector("#ihLeagueClose").focus({ preventScroll: true }); }
     
     
    function close() { if (!modal.classList.contains("open")) return;
modal.classList.remove("open"); if (back && back.focus) back.focus({ preventScroll: true }); }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    btn.addEventListener("click", open);
    /* opened before the leagues had come: the window fills by itself */
    new MutationObserver(function () { if (modal.classList.contains("open")) { render(search.value); measure(); } }).observe(sel, { childList: true });
    modal.querySelector("#ihLeagueClose").addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    search.addEventListener("input", function () { render(search.value); list.scrollTop = 0; measure(); });
     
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
