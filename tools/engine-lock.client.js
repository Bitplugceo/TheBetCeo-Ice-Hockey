/* Design: One lock for every engine; the PIN is checked by the worker only. */
(function () {
  var C = window.ENGINE_LOCK_CFG || {}, base = String(C.base || "").replace(/\/+$/, ""), KEY = C.key || "ENGINE_LOCK_TOKEN_V3";
  if (!base || typeof window.fetch !== "function" || window.__engineLock) return;
  var nf = window.fetch, mode = "checking", mem = null, memLost = false, busy = false, retries = 0, HOLD_MS = 6e5;
  /* LOCKED NOTE #551: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #583: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function load() { if (memLost && (!mem || Number(mem.exp) > Date.now() + 30000)) return mem; /* an unlock that is over never hides a newer one of another tab */ /* the stored one counts: locked in another tab is locked here too */ try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) { return mem; } }
  function tok() { var t = load(); return t && t.token && Number(t.exp) > Date.now() + 30000 ? String(t.token) : ""; }
  function save(t) { mem = t; try { localStorage.setItem(KEY, JSON.stringify(t)); memLost = false; } catch (_e) { memLost = true; } }
  /* LOCKED NOTE #200: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function clearTok() { mem = null; try { localStorage.removeItem(KEY); memLost = false; } catch (_e) { memLost = true; } }
  /* until when an unlock counts, by the clock of this phone. A clock that is wrong, or an answer without an end, gets the 12 hours of an unlock from now: the server itself says when it is over */
  /* LOCKED NOTE #872: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function until(exp) { var left = Number(exp) - Date.now(); return left > 6e4 && left < 432e5 + 6e4 ? Number(exp) : Date.now() + 432e5; }
  /* the unlock another tab got in the meantime, or "" */
  /* LOCKED NOTE #18: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function newer(used) { if (mem && String(mem.token) === used) mem = null; var t = tok(); return t && t !== used ? t : ""; }
  function open() { return !!tok(); }
  var CSS = "#engineLockOverlay{position:fixed;inset:0;z-index:2147483646;background:#0c0c0e;display:flex;align-items:center;justify-content:center;padding:24px;padding-top:max(24px,env(safe-area-inset-top));padding-bottom:max(24px,env(safe-area-inset-bottom));box-sizing:border-box}"
    + "#engineLockOverlay.hidden{display:none!important}"
    + "#engineLockOverlay{overflow-y:auto;height:100vh;height:100dvh}#engineLockOverlay>*{margin:auto}"
    + "body:has(#engineLockOverlay:not(.hidden))>*:not(#engineLockOverlay){visibility:hidden}"
    + ".engine-lock-card{width:100%;max-width:300px;background:#17171a;border:1px solid #2b2b30;border-radius:14px;padding:28px 22px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}"
    + ".engine-lock-title{color:#fff;font-size:16px;font-weight:900;letter-spacing:.5px;margin:0 0 6px}"
    + ".engine-lock-sub{color:#9aa0a8;font-size:12px;margin:0 0 18px}"
    + ".engine-lock-input{width:100%;font-size:22px;letter-spacing:8px;text-align:center;padding:12px 10px;border-radius:8px;border:1px solid #3a3a40;background:#0c0c0e;color:#fff;margin-bottom:12px;box-sizing:border-box}"
    + ".engine-lock-btn{width:100%;padding:12px;border-radius:8px;border:none;background:#c91920;color:#fff;font-weight:800;font-size:14px;cursor:pointer}"
    + ".engine-lock-error{color:#ff5c61;font-size:12px;font-weight:700;min-height:16px;margin-top:10px}";
  function css() { if (document.getElementById("engineLockCss")) return; var st = document.createElement("style"); st.id = "engineLockCss"; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
  function overlay() {
    var o = document.getElementById("engineLockOverlay");
    if (o) { wire(o); return o; }
    if (!document.body) return null;
    css();
    o = document.createElement("div"); o.id = "engineLockOverlay"; o.className = "hidden";
    o.innerHTML = '<div class="engine-lock-card"><div class="engine-lock-title"></div><div class="engine-lock-sub">Enter PIN to unlock</div>'
      /* LOCKED NOTE #870: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      + '<div class="engine-lock-sub" style="font-size:10px;margin-top:6px;">Checked by the server: without your PIN the engine\'s data and feeds stay closed. One unlock lasts 12 hours on this device.</div>'
      + '<input type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="8" id="engineLockInput" class="engine-lock-input" placeholder="••••" aria-label="Engine PIN">'
      /* LOCKED NOTE #869: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      + '<button type="button" class="engine-lock-btn" id="engineLockBtn">Unlock</button><div class="engine-lock-error" id="engineLockError" role="alert"></div></div>';
    o.querySelector(".engine-lock-title").textContent = "🔒 " + (C.title || "TheBetCeo") + " ⚡";
    document.body.appendChild(o); wire(o);
    return o;
  }
  function wire(o) {
    if (o.__engineLockWired) return; o.__engineLockWired = true;
    var b = o.querySelector("#engineLockBtn"), i = o.querySelector("#engineLockInput");
    if (b) b.addEventListener("click", function () { unlock(); });
    if (i) i.addEventListener("keydown", function (e) { if (e.key === "Enter") unlock(); });
    /* LOCKED NOTE #100: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* Design (owner's order of 24 Dec 2026): a complete PIN is sent by itself, the button stays. The server never tells how long the PIN is and wrong tries cost a wait, so this device
       keeps only the LENGTH of the last right PIN: the first unlock on a device is by the button, from then on by itself. Two wrong ones in a row by itself: the PIN may have another length now, so the button is asked for again. */
    if (i) i.addEventListener("input", function () { var v = i.value.trim(), up = v.length > typed; typed = v.length; if (up && v.length === pinLen() && !busy) unlock(true); });
    /* Owner order (26 Dec 2026): instant unlock every time, no button press. When this device/address does not know the PIN length yet (first time, new mirror address, length forgotten), a complete-looking PIN (4 to 8 digits) is sent by itself once typing pauses, or at once at 8 digits. Known length still sends the moment it is complete. One send per entry; wrong PIN clears and can be retyped; button and Enter still work. */
    if (i) i.addEventListener("input", function () { var v = i.value.trim(); if (v.length < 4) autoSent = ""; if (pinLen() || busy) return; clearTimeout(autoTimer); if (!/^\d{4,8}$/.test(v)) return; var send = function () { var now = i.value.trim(); if (!busy && /^\d{4,8}$/.test(now) && now !== autoSent) { autoSent = now; unlock(true); } }; if (v.length === 8) send(); else autoTimer = setTimeout(send, 400); });
  }
  var typed = 0, missed = 0, autoTimer = null, autoSent = "";
  function pinLen() { try { var n = Number(localStorage.getItem(KEY + "_LEN")); return n >= 4 && n <= 8 ? n : 0; } catch (_e) { return 0; } }
  function keepLen(n) { try { if (n) localStorage.setItem(KEY + "_LEN", String(n)); else localStorage.removeItem(KEY + "_LEN"); } catch (_e) { } }
  /* the PIN that was sent never stays in the field; one that was typed since then does */
  /* LOCKED NOTE #873: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function emptied(inp, pin) { if (inp && inp.value.trim() === pin) inp.value = ""; typed = inp ? inp.value.trim().length : 0; }
  var pendingShow = null;
  function show(msg) {
    clearTok();
    var o = overlay(); if (!o) { pendingShow = msg || ""; return; }
    plain(); var wasHidden = o.classList.contains("hidden"), inp = document.getElementById("engineLockInput"), er = document.getElementById("engineLockError");
    o.classList.remove("hidden");
    if (wasHidden) { typed = 0; if (inp) { inp.value = ""; try { inp.focus(); } catch (_f) { } } if (er) er.textContent = msg || ""; }
    else if (er && msg && !er.textContent) er.textContent = msg;
  }
  /* LOCKED NOTE #875: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function hide() { pendingShow = null; plain(); var o = document.getElementById("engineLockOverlay"); if (!o) return; o.classList.add("hidden"); var i = o.querySelector("#engineLockInput"); if (i) i.value = ""; typed = 0; }
  /* the server answered: the line under the title no longer says that it did not */
  /* LOCKED NOTE #491: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function plain() { var o = document.getElementById("engineLockOverlay"), s = o && o.querySelector(".engine-lock-sub"); if (s) s.textContent = "Enter PIN to unlock"; }
  /* LOCKED NOTE #1646: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* Owner's order (29 Dec 2026): the page opens only when the server has said that the unlock of this device counts. Until then, and while the server can not be reached, the PIN screen stands over it; the unlock itself is kept. */
  var sure = ""; /* the unlock that the server has confirmed */
  var CHECKING = "Checking your unlock…", NO_PIN = "No PIN is saved on the server, so the engine stays locked", again = 0;
  function stand(t) { var o = overlay(); if (!o) return; o.classList.remove("hidden"); sub(t); }
  function later(ms) { clearTimeout(again); again = setTimeout(function () { if (mode !== "unreachable") return; if (document.hidden) return later(5000); check(); }, ms); }
  window.addEventListener("online", function () { if (mode === "unreachable") later(500); });
  function sub(t) { var o = overlay(); var s = o && o.querySelector(".engine-lock-sub"); if (s) s.textContent = t; }
  function waitOpen(init, input) {
    return new Promise(function (res, rej) {
      /* LOCKED NOTE #712: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      var t0 = Date.now(), sig = init && init.signal || input && typeof input === "object" && input.signal;
      (function poll() {
        if (sig && sig.aborted) { var e; try { e = new DOMException("The operation was aborted.", "AbortError"); } catch (_d) { e = new Error("aborted"); e.name = "AbortError"; } return rej(e); }
        if (open()) return res();
        if (Date.now() - t0 > HOLD_MS) return rej(new TypeError("Failed to fetch (engine locked: enter your PIN)"));
        setTimeout(poll, 400);
      })();
    });
  }
  function workerUrl(input) { var u = ""; try { u = typeof input === "string" ? input : input && input.url ? String(input.url) : String(input || ""); } catch (_e) { u = ""; } return u.indexOf(base + "/") === 0 && u.indexOf(base + "/lock/v1/") !== 0 ? u : ""; }
  function withTok(input, u, t) {
    var h = u.indexOf("#"), core = h >= 0 ? u.slice(0, h) : u, frag = h >= 0 ? u.slice(h) : "";
    core = core.replace(/([?&])lk=[^&]*&?/g, "$1").replace(/[?&]$/, ""); /* never two of them */
    var u2 = core + (core.indexOf("?") >= 0 ? "&" : "?") + "lk=" + encodeURIComponent(t) + frag;
    return typeof input === "string" || !input || !input.url ? u2 : new Request(u2, input);
  }
  /* a request of the page itself that has no limit of its own is given up after a minute and a half: one that hangs would hold up every later one of its kind */
  function limited(input, init) {
    if (init && init.signal || typeof input !== "string" || typeof AbortController !== "function") return init;
    var c = new AbortController(); setTimeout(function () { var e = new Error("no answer in time"); e.name = "TimeoutError"; try { c.abort(e); } catch (_e) { } }, 90000);
    return Object.assign({}, init, { signal: c.signal });
  }
  window.fetch = function (input, init) {
    var u = workerUrl(input); if (!u) return nf.apply(this, arguments);
    var self = this;
    function run() {
      var lim = limited(input, init);
      /* LOCKED NOTE #822: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      var used = tok();
      /* LOCKED NOTE #574: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      return nf.call(self, used ? withTok(input, u, used) : input, lim).then(function (res) {
        if (!res || res.status !== 401) return res;
        return res.clone().json().catch(function () { return null; }).then(function (j) {
          if (!j || j.error !== "pin_required") return res;
          mode = "worker"; if (newer(used)) return run(); show("Your unlock expired — enter your PIN"); return waitOpen(init, input).then(run);
        });
      });
    }
    if (!open()) ended();
    return open() ? run() : waitOpen(init, input).then(run);
  };
  /* Design: the unlock can end while the app stands open. Then every request waits, so the PIN screen has to come up by itself; without it the app looks frozen. */
  function ended() { if (mode === "checking" || open()) return; var o = document.getElementById("engineLockOverlay"); if (!o || o.classList.contains("hidden")) show("Your unlock expired — enter your PIN"); }
  setInterval(ended, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ended(); });
  /* unlocked in another tab: this one opens too */
  /* LOCKED NOTE #571: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  window.addEventListener("storage", function (e) { if (e.key !== KEY || !tok()) return; var o = document.getElementById("engineLockOverlay"); if (o && !o.classList.contains("hidden")) check(); });
  /* [status, answer] of the lock server, or a fault after 15 seconds without one */
  function ask(path, init) {
    return new Promise(function (res, rej) {
      /* LOCKED NOTE #552: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      var c = typeof AbortController === "function" ? new AbortController() : null, t = setTimeout(function () { rej(new Error("no answer in time")); try { if (c) c.abort(); } catch (_e) { } }, 15000); if (c) init.signal = c.signal;
      nf(base + path, init).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { clearTimeout(t); res([r.status, j]); }); }).catch(function (e) { clearTimeout(t); rej(e); });
    });
  }
  function check() {
    var t = load(), asked = String(t && t.token || "");
    /* LOCKED NOTE #19: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    ask("/lock/v1/check?token=" + encodeURIComponent(asked), { cache: "no-store" }).then(function (a) { var j = a[1];
      if (j && j.configured === true) { mode = "worker"; retries = 0; if (j.valid === true && asked && tok() === asked) { sure = asked; hide(); } else if (newer(asked)) { if (tok() === sure) hide(); else check(); /* the unlock of another tab is asked for too */ } else show(""); return; }
      /* LOCKED NOTE #871: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (a[0] >= 200 && a[0] < 300 && j && j.configured === false) { mode = "nopin"; retries = 0; show(""); sub(NO_PIN); return; } /* a server without a PIN opens nothing */
      throw new Error("lock check: unexpected answer");
    }).catch(function () {
      if (sure && tok() === sure) { mode = "worker"; hide(); return; }
      mode = "unreachable";
      stand(tok() ? "Can't reach the server to check your unlock — trying again" : "Enter PIN to unlock (lock server not reachable — check your connection)");
      later(Math.min(30000, 3000 * Math.pow(2, retries++)));
    });
  }
  function unlock(own) {
    var inp = document.getElementById("engineLockInput"), er = document.getElementById("engineLockError"), pin = String(inp && inp.value || "").trim();
    /* LOCKED NOTE #20: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (busy) return;
    /* LOCKED NOTE #21: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!/^\d{4,8}$/.test(pin)) { if (er) er.textContent = "Enter your PIN first (4 to 8 digits)"; return; }
    busy = true; if (er) er.textContent = "Checking…";
    ask("/lock/v1/unlock", { method: "POST", cache: "no-store", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pin: pin }) })
      .then(function (a) {
        var s = a[0], j = a[1];
        if (j && j.ok && j.token) { sure = String(j.token); save({ token: sure, exp: until(j.exp) }); keepLen(pin.length); missed = typed = 0; mode = "worker"; if (er) er.textContent = ""; if (inp) inp.value = ""; hide(); return; }
        /* LOCKED NOTE #806: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (s >= 200 && s < 300 && j && j.configured === false) { mode = "nopin"; if (inp) inp.value = ""; typed = 0; /* a typed PIN never stays in the page */ if (er) er.textContent = ""; sub(NO_PIN); return; }
        emptied(inp, pin);
        if (j && j.wrong && own === true && ++missed >= 2) { missed = 0; keepLen(0); }
        if (j && (j.locked || j.retryInMs > 0)) { if (er) er.textContent = "Too many wrong PINs — try again in " + Math.ceil(Number(j.retryInMs || 0) / 1000) + "s"; return; }
        if (j && j.wrong) { if (er) er.textContent = "Wrong PIN" + (j.triesLeft != null ? " (" + j.triesLeft + " tries before a wait)" : ""); return; }
        /* LOCKED NOTE #22: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (j && j.error === "pin_not_4_to_8_digits") { if (er) er.textContent = "The PIN saved on the server is not 4 to 8 digits. Save a new one, then try again"; return; }
        if (j && j.error === "not_the_engines_page") { if (er) er.textContent = "The PIN works only on the engine's own page. Open the engine from your home screen or its own address. This page is " + location.host; return; }
        if (j && j.error) { if (er) er.textContent = "The lock server can't check your PIN right now — try again in a minute"; return; }
        if (er) er.textContent = s === 429 ? "Server is rate-limited — wait a minute and press Unlock again" : "Can't reach the lock server — check your connection and try again";
      })
      /* LOCKED NOTE #874: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      .catch(function () { emptied(inp, pin); if (er) er.textContent = "Can't reach the lock server — check your connection and try again"; })
      .then(function () { busy = false; });
  }
  /* called by the first line of the page itself: the PIN screen stands over the page before anything of it is drawn */
  var early = false;
  function cover() { var o = overlay(); if (!o) return; early = true; if (tok()) stand(CHECKING); else o.classList.remove("hidden"); }
  window.__engineLock = { mode: function () { return mode; }, token: tok, show: show, check: check, cover: cover };
  window.engineRelock = function () { mode = "worker"; show(""); };
  /* LOCKED NOTE #876: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function boot() { var o = overlay(); if (!o) return; var i = document.getElementById("engineLockInput"); if (i && !early) i.value = ""; /* what is typed while the page still loads stays */ if (pendingShow !== null) show(pendingShow); else if (tok()) stand(CHECKING); else { o.classList.remove("hidden"); if (i) try { i.focus(); } catch (_f) { } } check(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
