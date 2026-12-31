/* PART of index.html. */
(function(){
  try {
    const _ownerOff = (function(){try{return localStorage.getItem("IH_LEARNER_OWNER_OFF")==="1";}catch(_o){return false;}})();
    /* Batch 4: kill switch stops all; LEARN/OFF chosen by the owner is
       preserved, never forced back to GUARD. Default is GUARD only when
       no mode was ever chosen. */
    const _state = (typeof window.ihALGetState === "function" ? window.ihALGetState() : null) || window.__ihALState || window.g_ihAL;
    const _mode = _ownerOff ? "OFF" : (_state && ["GUARD","LEARN","OFF"].includes(String(_state.mode||"").toUpperCase()) ? String(_state.mode).toUpperCase() : "GUARD");
    if (typeof window.ihALSetMode === "function") window.ihALSetMode(_mode);
    else if (_state) _state.mode = _mode;
    if (window.ihOmega && typeof window.ihOmega.setLevel === "function") window.ihOmega.setLevel(3);
  } catch(_e){}
})();
