/* PART of index.html. */
function withErrorBoundary(fn, context) {
   
  return async function (...args) {
     
    try {
      return await fn.apply(this, args);
    } catch (err) {
      const msg = err?.message || String(err);
       
      if (typeof engineDebug === "function")
        engineDebug("ERROR BOUNDARY [" + context + "]: " + msg, { stack: err?.stack });
       
      if (typeof triggerGlobalEngineAlert === "function")
        triggerGlobalEngineAlert(context + " crashed: " + msg);
      const rb = document.getElementById("runBtn");
      if (rb) rb.disabled = false;
      return null;
    }
  };
}

 
 
 
 

 
 
 
 
 
 
 

 

 
 
 
 
try {
  if (typeof filterEventsAsOf === "function") window.filterEventsAsOf = filterEventsAsOf;
} catch (_exposeErr) {}

 
 

 
 





var IH_LABEL_FORM_SEL = "input,select,textarea,button";
function ihLabelEligible(el) {
  if (!el || el.nodeType !== 1 || el.matches(IH_LABEL_FORM_SEL + ",script,style")) return false;
  if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,.team-drop,.dropdown-list,button,.last5-label-note")) return false;
  return !el.querySelector(IH_LABEL_FORM_SEL);
}
 
function ihLabelCapture() {
  const root = document.querySelector(".wrapper"); if (!root) return null;
  const map = new Map();
   
  root.querySelectorAll("*").forEach((el) => {
    if (!ihLabelEligible(el)) return;
    if (el.parentElement && map.has(el.parentElement)) return;  
    map.set(el, { html: el.innerHTML, cls: el.getAttribute("class"), style: el.getAttribute("style"), title: el.getAttribute("title"), hidden: el.hidden });
  });
  const all = new Set(root.querySelectorAll("*"));
  return { map, all };
}
