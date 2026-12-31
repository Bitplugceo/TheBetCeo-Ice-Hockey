/* PART of index.html. */
(function () {
"use strict";
if (window.__ihEvPromotionsAdapterInstalled) return;
window.__ihEvPromotionsAdapterInstalled = true;
function state() {
  try { return JSON.parse(localStorage.getItem("IH_GOD_AUTONOMY_V1") || "null"); } catch (_e) { return null; }
}
window.ihEvPromotions = {
  liveEntries: function () {
    var s = state(), out = [];
    var canaries = {};
    ((s && s.canaries) || []).forEach(function (c) { if (c && c.changeId) canaries[c.changeId] = c; });
    ((s && s.changes) || []).forEach(function (ch) {
      if (!ch) return;
      var c = canaries[ch.id];
      var st = c ? (c.status === "PASSED" ? "CHAMPION" : c.status === "WATCHING" ? "CANARY" : "ROLLED_BACK") : (ch.type === "CANARY_ROLLBACK" ? "ROLLED_BACK" : "CHAMPION");
      out.push({
        scope: String(ch.scope || ""), state: st, kind: String(ch.type || ""),
        explanation: String(ch.reason || "") + (st === "CANARY" ? " Watching at full traffic (100% of games), not a share; auto-rollback on proven harm." : ""),
        monitor: c ? { verdict: String(c.status || ""), n: Number(c.settledEvents || c.checkedEvents || 0), need: 40 } : null,
        history: [{ atMs: Date.parse(ch.at) || 0, from: ch.oldValue, to: ch.newValue }]
      });
    });
    return out;
  },
  killed: function () {
    try { var g = typeof window.ihALGetState === "function" ? window.ihALGetState() : null; return localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || !!(g && g.mode === "OFF"); } catch (_e) { return false; }
  },
  kill: function (on) {
    /* Design: The owner's on/off choice is kept; nothing switches it back. */
    try { localStorage.setItem("IH_LEARNER_OWNER_OFF", on ? "1" : "0"); if (typeof window.ihALSetMode === "function") window.ihALSetMode(on ? "OFF" : "GUARD"); } catch (_e) {}
  },
  state: function () { return null; }
};
})();
