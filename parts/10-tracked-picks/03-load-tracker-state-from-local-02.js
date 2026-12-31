/* PART of index.html. */
}
 
 
let g_ihTrackerSavedBody = "";
/* what this tab last read or wrote in the storage */
let g_trackerDiskSeen = null;
/* one short number for a long text */
function ihTrackerHash53(str) { let h1 = 3735928559, h2 = 1103547991; const t = String(str == null ? "" : str); for (let i = 0; i < t.length; i++) { const ch = t.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909); h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
const ihTrackerDiskMark = text => typeof text === "string" && text ? text.length + "|" + ihTrackerHash53(text) : "";
async function ihTrackerJoinOtherTab() {
const key = getTrackerLocalStateStableKey();
if (!key || g_trackerDiskSeen === null) return;
const text = await readAsyncStorage(key);
if (typeof text !== "string" || !text || ihTrackerDiskMark(text) === g_trackerDiskSeen) return;
let other = null;
try { other = JSON.parse(text); } catch (_e) { return; }
if (!other || typeof other !== "object") return;
AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, other));
g_trackerDiskSeen = ihTrackerDiskMark(text);
}
/* the picks as text, without the counter of the joins and the time; the same text as JSON.stringify gives, written in short pieces */
async function ihTrackerText(state) {
const parts = Object.keys(state).filter(k => k !== "vId" && k !== "updatedAt").map(k => {
const v = state[k];
return (k === "activePicks" || k === "archivedPicks") && Array.isArray(v) ? { k: k, list: v.slice() } : { k: k, text: JSON.stringify(v) };
});
for (const part of parts) {
if (!part.list) continue;
const out = [];
for (const p of part.list) {
if (window.ihBreath && window.ihBreath.due()) await window.ihBreath();
out.push(JSON.stringify(p) ?? "null");
}
part.text = "[" + out.join(",") + "]";
}
return "{" + parts.filter(x => x.text !== undefined).map(x => JSON.stringify(x.k) + ":" + x.text).join(",") + "}";
}
let g_ihFullSaveAt = 0;
async function _saveTrackerStateToLocalUnsafe() {
try {
    if (g_trackerReadUnsure) {
      const onDisk = await loadTrackerStateFromLocal();
      if (onDisk) AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, onDisk));
      if (g_trackerCanonicalReadUnsure) throw new Error("Local storage could not be read; the picks are kept and saved with the next try.");
}
const _breath = async () => { if (window.ihBreath) await window.ihBreath(); };
await ihTrackerJoinOtherTab();
await _breath();
/* Design: picks that are just as they were at the last full save are not sorted, counted and written again; every five minutes they are. */
if (g_ihTrackerSavedBody && Date.now() - g_ihFullSaveAt < 3e5 && Date.now() >= g_ihFullSaveAt) {
  if (g_ihTrackerSavedBody === getTrackerLocalStateStableKey() + await ihTrackerText(AppState.tracker.state)) return true;
  await _breath();
}
