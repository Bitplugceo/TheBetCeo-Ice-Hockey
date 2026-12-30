/* PART of index.html. */

 
 
function renderEngineDebugPanel() {
   
  if (isTrackerDebugView() || isTrackerReportView()) {
    renderTrackerAnalytics();
  }
}

 
 

 


 
 
 


 
 
 
 
 

 
 
 

 
 

 
 
const AFDB = (function () {
  const LOG_LIMIT = 600;
  let _log = [];
  let _isOpen = false;
  let _showOnlyErrors = false;
  let _currentLogLevel = "ALL";
   
  const LEVELS = {
    BOOT: { color: "#7aa6ff" },
    NET: { color: "#4ea9ff" },
    FETCH: { color: "#49d45f" },
    FILL: { color: "#2aff9e" },
    PICK: { color: "#d4af37" },
    H2H: { color: "#c678dd" },
    SUCCESS: { color: "#49d45f" },
    WARN: { color: "#ffcf73" },
    ERROR: { color: "#ff5c61" },
    INFO: { color: "#aaa" },
    ENGINE: { color: "#d4af37" },
    TRACKER: { color: "#4ea9ff" },
    VERDICT: { color: "#49d45f" },
  };
   
  const ICONS = {
    BOOT: "\u2699\ufe0f",
    NET: "\ud83c\udf10",
    FETCH: "\ud83d\udce1",
    FILL: "\u270f\ufe0f",
    PICK: "\ud83d\udccc",
    H2H: "\ud83d\udd04",
    SUCCESS: "\u2705",
    WARN: "\u26a0\ufe0f",
    ERROR: "\u274c",
    INFO: "\u2139\ufe0f",
    ENGINE: "\u2699\ufe0f",
    TRACKER: "\ud83d\udcca",
    VERDICT: "\ud83c\udf96\ufe0f",
  };
   
 
  function esc(s) {
     
    if (typeof escapeHtml === "function") return escapeHtml(s);
    if (typeof safeText === "function") return safeText(s);
     
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
   
  function log(level, section, msg, data) {
     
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
   
  function _render() {
    const panel = document.getElementById("afdbPanel");
    if (!panel) return;
     
    const visibleLogs = _log.filter(
      (e) =>
        _currentLogLevel === "ALL" ||
        e.level === _currentLogLevel ||
        (_currentLogLevel === "ERROR" && e.level === "VERDICT") ||
        (_currentLogLevel === "WARN" && (e.level === "ERROR" || e.level === "VERDICT")),
    );
     
    const logRows = visibleLogs
      .map((e) => {
        const def = LEVELS[e.level] || LEVELS.INFO;
        const icon = ICONS[e.level] || "\u2022";
        let dataHtml = "";
         
        if (e.data !== null) {
          let ds;
           
          try {
            ds = typeof e.data === "object" ? JSON.stringify(e.data, null, 2) : String(e.data);
          } catch (x) {
            ds = String(e.data);
          }
           
          dataHtml =
            '<pre style="color:#888;font-size:9px;margin:4px 0 0 0;padding:6px;background:#070707;border-left:2px solid #222;white-space:pre-wrap;word-break:break-all;">' +
            esc(ds) +
            "</pre>";
        }
         
        return (
          '<div style="padding:8px;border-bottom:1px solid #151515;"><div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;"><span style="color:#555;font-size:9px;min-width:65px;flex-shrink:0;">' +
          esc(e.ts) +
          '</span><span style="color:' +
          def.color +
          ';font-size:10px;font-weight:900;min-width:75px;flex-shrink:0;">' +
          icon +
          " " +
          esc(e.level) +
          '</span><span style="color:#777;font-size:9px;min-width:80px;flex-shrink:0;">[' +
          esc(e.section) +
          ']</span><span style="color:' +
          def.color +
          ';font-size:11px;font-weight:700;flex:1;white-space:pre-wrap;">' +
          esc(e.msg) +
          "</span></div>" +
          dataHtml +
          "</div>"
        );
      })
      .join("");
     
    const headerBtns =
      '<button onclick="AFDB.copy(this)" style="background:#111;border:1px solid #333;color:#49d45f;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📋 Copy Log</button><button onclick="AFDB.clear()" style="background:#111;border:1px solid #333;color:#ff5c61;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">🗑️ Clear</button><button onclick="typeof triggerTrackerMilitaryRaid === \'function\' ? triggerTrackerMilitaryRaid() : AFDB.runTestFetch()" style="background:#2a0608;border:1px solid #d91f26;color:#fff;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;box-shadow:0 0 8px rgba(217,31,38,0.4);">🚨 MILITARY RAID</button><button onclick="window.openVisualReportFromDebug()" style="background:#111;border:1px solid #333;color:#d4af37;padding:6px 12px;font-size:11px;font-weight:700;cursor:pointer;border-radius:4px;">📊 Tracker Report</button><button onclick="AFDB.close()" style="background:#111;border:1px solid #555;color:#ccc;padding:6px 12px;font-size:11px;font-weight:900;cursor:pointer;border-radius:4px;">✕ Close</button>';
     
    const emptyMsg = _log.length
      ? "No entries at this level."
      : "No log entries yet. Run a fetch.";
    const filterLabel = `\ud83c\udfaf LEVEL: ${_currentLogLevel}`;
    const driftHtml = "";
     
     
    const wasAt = panel.children[1] ? panel.children[1].scrollTop : 0, wasHigh = panel.children[1] ? panel.children[1].scrollHeight : 0;
    panel.innerHTML =
      '<div style="background:#080808;border-bottom:1px solid #222;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0;position:relative;">' + (typeof ihUsageBadgeHtml === "function" ? ihUsageBadgeHtml() : "") + '<div style="display:flex;align-items:center;gap:6px;"><button type="button" id="appNotifyBtn" title="Notifications" aria-label="Notifications" onclick="window.appNotifyPanel&&window.appNotifyPanel()" style="background:none;border:0;font-size:18px;padding:0 2px;cursor:pointer;line-height:1;">\ud83d\udd14</button><div style="color:#d4af37;font-size:14px;font-weight:900;letter-spacing:1px;">\ud83d\udd2c AUTO-FETCH DEBUG BRAIN (ICE HOCKEY)</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      headerBtns +
      "</div></div>" +
      driftHtml +
      '<div style="display:flex;flex-direction:column;flex:1;overflow-y:auto;background:#0a0a0a;"><div style="flex:1;"><div style="padding:10px 12px;background:#111;color:#d4af37;font-size:11px;font-weight:900;text-transform:uppercase;position:sticky;top:0;z-index:10;border-bottom:1px solid #222;display:flex;justify-content:space-between;align-items:center;"><span>\ud83d\udce1 FETCH & ENGINE LOGS</span><button onclick="AFDB.toggleFilter()" style="background:none;border:none;color:#4ea9ff;font-size:14px;font-weight:bold;cursor:pointer;">' +
      filterLabel +
      '</button></div><div style="padding-bottom:15px;">' +
      (logRows ||
        '<div style="color:#555;font-size:12px;text-align:center;padding:30px;font-weight:bold;">' +
          emptyMsg +
          "</div>") +
      "</div></div></div>";
    if (wasAt && panel.children[1]) panel.children[1].scrollTop = wasAt + Math.max(0, panel.children[1].scrollHeight - wasHigh); /* new lines come in at the top: the line that is being read stays in its place */
  }
   
  function open() {
    _isOpen = true;
    const ov = document.getElementById("afdbOverlay");
     
    if (ov) {
      ov.style.display = "flex";
      _render();
    }
    try { if (typeof ihUsageRefresh === "function") ihUsageRefresh(); } catch (_e) {}
  }
   
  function close() {
    _isOpen = false;
    const ov = document.getElementById("afdbOverlay");
    if (ov) ov.style.display = "none";
  }
   
  async function runTestFetch() {
     
    try {
      let waitCycles = 0;
       
      while (typeof g_trackerState === "undefined" && waitCycles < 20) {
        await new Promise((r) => setTimeout(r, 100));
        waitCycles++;
      }
    } catch (e) {
      engineDebug("Wait-for-tracker-state loop failed", { error: e?.message || String(e) });
    }
    let totalSuspects = 0;
    if (typeof _schedCache !== "undefined") _schedCache.clear();
    if (typeof _summaryCache !== "undefined") _summaryCache.clear();
if (typeof _fixtureCache !== "undefined") _fixtureCache.clear();
    if (typeof _teamCatalogCache !== "undefined") _teamCatalogCache.clear();
    const inputsToCheck = ["aFTScored", "bFTScored", "ftMarket", "p1Market", "teamAMarket", "teamBMarket"];
     
    inputsToCheck.forEach((id) => {
      const el = document.getElementById(id);
      const val = el ? el.value.trim() : "";
       
      if (val && /[^0-9,.\s-]/.test(val)) {
         
        log(
          "ERROR",
          "UI INPUT",
          "Invalid characters detected in " + id + ': "' + val + '". Math engine will crash.',
        );
        totalSuspects++;
      }
    });
     
    const active =
      typeof g_trackerState !== "undefined" && Array.isArray(g_trackerState.activePicks)
        ? g_trackerState.activePicks
        : [];
     
    const memCount =
      typeof g_engineLineMemory !== "undefined" ? Object.keys(g_engineLineMemory || {}).length : 0;
     
    if (memCount > 450) {
      log("ERROR", "STORAGE", "Line memory nearing maximum capacity (500). Pruning imminent.");
      totalSuspects++;
    }
     
    if (active.length > 490) {
      log("ERROR", "STORAGE", "Active picks array is critically full (Limit: 500).");
      totalSuspects++;
    }
     
     
    const league =
      document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value;
    const tA = document.getElementById("teamAName") && document.getElementById("teamAName").value;
    const tB = document.getElementById("teamBName") && document.getElementById("teamBName").value;
     
    const isHockeyLeague = !!(window.isIceHockeyLeague && window.isIceHockeyLeague(league));
     
    if (isHockeyLeague && tA && tB) {
       
      try {
        await fetchMatchData();
      } catch (e) {
        log("ERROR", "NETWORK", "Live sweep failed: " + e.message);
        totalSuspects++;
      }
    }
     
    const verdictMsg =
      totalSuspects === 0
        ? "Raid complete.\nNo suspects found in this diagnostic sweep."
        : "Raid complete.\nCaught " + totalSuspects + " Thieves and locked them behind the bars.";
     
    const verdictEntry = {
      ts: ihFmt12Time(new Date(), true),
      level: totalSuspects === 0 ? "VERDICT" : "ERROR",
      section: "POLICE RAID",
      msg: verdictMsg,
      data: null,
    };
    _log.unshift(verdictEntry);
    if (_log.length > LOG_LIMIT) _log = _log.slice(0, LOG_LIMIT);
    if (_isOpen) _render();
     
    setTimeout(() => {
      const idx = _log.indexOf(verdictEntry);
       
      if (idx !== -1) {
        _log.splice(idx, 1);
        if (_isOpen) _render();
      }
    }, 7000);
  }
   
  return {
    log,
    clear,
    copy,
    toggleFilter,
    open,
    close,
    runTestFetch,
    get isOpen() {
      return _isOpen;
    },
    get logs() {
      return _log;
    },
  };
})();
