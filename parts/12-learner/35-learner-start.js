/* PART of index.html. */
 
(function(){
  try {
     
    const _ownerOff = (function(){try{return localStorage.getItem("IH_LEARNER_OWNER_OFF")==="1";}catch(_o){return false;}})();
    if (typeof window.ihALSetMode === "function") window.ihALSetMode(_ownerOff ? "OFF" : "GUARD");
    else { try { const state=window.__ihALState || window.g_ihAL; if(state) state.mode=_ownerOff ? "OFF" : "GUARD"; } catch(_e){} }
    if (window.ihOmega && typeof window.ihOmega.setLevel === "function") window.ihOmega.setLevel(3);
  } catch(_e){}
})();
