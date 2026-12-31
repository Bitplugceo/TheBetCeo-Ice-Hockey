/* PART of index.html. */

    const expected = !!(err && err.ihExpectedNetwork === true);
     
    if (typeof window.engineDebug === "function") {
      window.engineDebug("UNHANDLED PROMISE REJECTION", { detail: reason, stack: stack, expected: expected });
    }
  }
  window.addEventListener("load", function () { setTimeout(function () { window.__BETCEO_PAGE_LOADED = true; }, 0); });
  window.addEventListener("error", __betceoWatchdogError);
   
  if (!window.__IH_GLOBAL_REJECTION_LISTENER__) {
    window.__IH_GLOBAL_REJECTION_LISTENER__ = __betceoWatchdogRejection;
    window.addEventListener("unhandledrejection", window.__IH_GLOBAL_REJECTION_LISTENER__);
  }
   
  const originalFetch = window.fetch;
   
  window.fetch = async function () {
    const args = arguments;
    const first = args[0];
    const url = typeof first === "string" ? first : first && first.url ? first.url : "";
     
    try {
      const res = await originalFetch.apply(this, args);
       
      if (res && !res.ok) {
         
        if (typeof window.engineDebug === "function") {
           
          window.engineDebug("WATCHDOG FETCH non-ok", {
            url: String(url).slice(0, 160),
            status: res.status,
          });
        }
      }
      return res;
    } catch (err) {
       
      if (typeof window.engineDebug === "function") {
         
        window.engineDebug("WATCHDOG FETCH threw", {
          url: String(url).slice(0, 160),
          error: err && err.message ? err.message : String(err),
        });
      }
      throw err;
    }
  };
   
  /* Design: the clocks start only when the page has arrived completely, so a slow network is not taken for a crash. */
  function whenLoaded(fn) { if (document.readyState === "loading") setTimeout(function () { whenLoaded(fn); }, 1000); else fn(); }
  setTimeout(function () { whenLoaded(function () {
     
    if (!window.__BETCEO_ENGINE_BOOT_SEEN) {
       
      spawnFatalTerminal(
        "Engine boot timeout — main script did not mark BOOT_SEEN within 15s (likely a parse error earlier in the file).",
        "watchdog",
        0,
        0,
        null,
      );
    }
  }); }, 15000);
   
  setTimeout(function () { whenLoaded(function () {
     
    if (window.__BETCEO_ENGINE_BOOT_SEEN && typeof window.runEngine !== "function") {
       
      spawnFatalTerminal(
        "Engine ready timeout — file parsed but runEngine was not defined.",
        "watchdog",
        0,
        0,
        null,
      );
    }
  }); }, 20000);
})();
