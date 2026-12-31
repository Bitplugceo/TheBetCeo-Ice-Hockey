/* PART of index.html. */
    const entry = {
      ts: ihFmt12Time(new Date(), true),
      level,
      section: section || "CORE",
      msg,
      data: data !== undefined ? data : null,
    };
    _log.unshift(entry);
    if (_log.length > LOG_LIMIT) _log = _log.slice(0, LOG_LIMIT);
    if (_isOpen) _render();
  }
   
  function clear() {
    _log = [];
    _render();
  }
   
  function toggleFilter() {
    const levels = ["ALL", "ERROR", "WARN"];
    _currentLogLevel = levels[(levels.indexOf(_currentLogLevel) + 1) % levels.length];
    _showOnlyErrors = _currentLogLevel !== "ALL";
    _render();
  }
   
  function copy(btnEl) {
     
    const visibleLogs = _log.filter((e) => _currentLogLevel === "ALL" || e.level === _currentLogLevel || (_currentLogLevel === "ERROR" && e.level === "VERDICT") || (_currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT")));
     
    const textArr = visibleLogs
      .slice()
      .reverse()
      .map((e) => {
        let line = "[" + e.ts + "] [" + e.level + "] [" + e.section + "] " + e.msg;
         
        if (e.data !== null) {
           
          try {
            line += " | " + JSON.stringify(e.data);
          } catch (x) {
            line += " | " + String(e.data);
          }
        }
        return line;
      });
    const text = textArr.join(String.fromCharCode(10, 10));
     
    const finish = (ok) => {
    if (!ok) log("WARN", "AFDB", "Clipboard blocked — log not copied");
    if (btnEl && !btnEl.isConnected) btnEl = [ ...document.querySelectorAll("#afdbPanel button") ].find(b => (b.getAttribute("onclick") || "").includes("AFDB.copy")) || btnEl;
       
      if (btnEl) {
        const origText = "📋 Copy Log";
        btnEl.innerHTML = ok ? "\u2705 COPIED!" : "\u274c FAIL";
         
        setTimeout(() => {
          if (btnEl) btnEl.innerHTML = origText;
        }, 1500);
      }
    };
     
    if (typeof copyTextToClipboard === "function") {
      copyTextToClipboard(text, finish);
    }   else if (navigator.clipboard && navigator.clipboard.writeText) {
       
      navigator.clipboard
        .writeText(text)
        .then(() => finish(true))
        .catch(() => {
           
          try {
             
            const ta = Object.assign(document.createElement("textarea"), {
              value: text,
              style: "position:fixed;opacity:0",
            });
            document.body.appendChild(ta); let copied = false;
        try { ta.select(); copied = document.execCommand("copy"); } finally { ta.remove(); }
        finish(copied === true);
          } catch (_) {
            finish(false);
          }
        });
    }   else {
       
      try {
         
        const ta = Object.assign(document.createElement("textarea"), {
          value: text,
          style: "position:fixed;opacity:0",
        });
        document.body.appendChild(ta); let copied = false;
        try { ta.select(); copied = document.execCommand("copy"); } finally { ta.remove(); }
        finish(copied === true);
      } catch (_) {
        finish(false);
      }
    }
  }
   
