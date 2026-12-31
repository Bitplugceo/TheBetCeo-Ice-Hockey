/* PART of index.html. */
      bodyEl.innerHTML += `
      <tr>
        <td colspan="8" style="padding:10px; text-align:center;">
          <button onclick="window.__trackerRenderLimit += 50; renderTrackedPicks();" style="background:#3a404c; color:#fff; border:none; padding:8px 16px; font-weight:bold; cursor:pointer;">Load More</button>
        </td>
      </tr>
    `;
    }
  });
}
 
/* the button that had the keyboard is found again by its own marks after the table was drawn anew */
function ihKeepFocus(box) {
const el = document.activeElement;
if (!el || el === box || !box.contains(el)) return () => {};
const sel = el.tagName.toLowerCase() + Array.from(el.attributes).filter(a => /^(?:data-|id$|class$)/.test(a.name)).map(a => "[" + a.name + "=" + JSON.stringify(a.value) + "]").join("");
return () => { try { if (document.activeElement === document.body) { const again = box.querySelector(sel); if (again) again.focus({ preventScroll: true }); } } catch (_f) {} };
}
let g_lastRenderedTrackerVersion = null;
/* everything that the report and the debug page show, as one short text */
function ihReportViewKey(view) {
const hash = a => { let h = 0; const t = (Array.isArray(a) ? a : []).map(x => typeof x === "string" ? x : JSON.stringify(x)).join("\n"); for (let i = 0; i < t.length; i++) h = (h << 5) - h + t.charCodeAt(i) | 0; return (a || []).length + ":" + h; };
return [ view, g_trackerState.updatedAt, document.getElementById("leagueSelect")?.value || "", hash(AppState.debug && AppState.debug.engineLog), hash(AppState.debug && AppState.debug.trackerLog) ].join("|");
}
