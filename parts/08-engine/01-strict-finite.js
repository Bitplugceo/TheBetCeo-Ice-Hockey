/* PART of index.html. */
 

 
 
 
 
 
 

 
 
 
 
 
function ihStrictFinite(v) {
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v !== "string") return false;
  const text = v.trim();
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return false;
  return Number.isFinite(Number(text));
}
 

 
 
 


 




 
 

 
 



 

 

 

 
 
if ("serviceWorker" in navigator) {
   
  window.addEventListener("load", function () {
    


    var _ihHadSwController = !!navigator.serviceWorker.controller;
     
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!_ihHadSwController) { _ihHadSwController = true; return; }
      window.__ihSwUpdatePending = true;
       
      function _ihTrySwReload() {
        if (!window.__ihSwUpdatePending) return;
        var ae = document.activeElement;
        var tag = ae && ae.tagName ? String(ae.tagName).toUpperCase() : "";
        var typing = tag === "INPUT" || tag === "TEXTAREA" || (ae && ae.isContentEditable);
         

        var busy = !!(window.__engineRunInProgress ||
          (typeof g_manualSettleInFlight !== "undefined" && g_manualSettleInFlight) ||
          (typeof g_trackerSaveInFlight !== "undefined" && g_trackerSaveInFlight) ||
          (window.__refreshOnOpen && window.__refreshOnOpen.held && window.__refreshOnOpen.held()));
         
        if ((document.hasFocus() && typing) || busy) {
          if (busy) setTimeout(_ihTrySwReload, 3000);
          var btn = document.getElementById("ihSwReloadBtn");
           
          if (!btn) {
            btn = document.createElement("button");
            btn.id = "ihSwReloadBtn";
            btn.type = "button";
            btn.textContent = "Update ready — reload";
            btn.style.cssText = "position:fixed;bottom:16px;right:16px;z-index:99999;background:#d4af37;color:#111;border:none;padding:10px 14px;font-weight:900;cursor:pointer;border-radius:6px;box-shadow:0 2px 12px rgba(0,0,0,.4)";
            btn.onclick = function () { window.__ihSwUpdatePending = false; window.location.reload(); };
            document.body.appendChild(btn);
          }
          return;
        }
        window.__ihSwUpdatePending = false;
        var b2 = document.getElementById("ihSwReloadBtn");
        if (b2) b2.remove();
        window.location.reload();
      }
       
      window.addEventListener("blur", function () {
        setTimeout(_ihTrySwReload, 2000);
      });
      setTimeout(_ihTrySwReload, 2500);
    });
     
    navigator.serviceWorker
      .register("sw-app.js?v=20261221b")
      .then(function (reg) {
         
        if (reg && reg.waiting) {
          try { reg.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (_e) {}
        }
         
        if (typeof engineDebug === "function") {
          engineDebug("Service worker registered", { scope: reg.scope });
        }
      })
      .catch(function (err) {
         
        if (typeof engineDebug === "function") {
           
          engineDebug("Service worker registration failed (non-fatal)", {
            error: err?.message || String(err),
          });
        }
      });
  });
}
