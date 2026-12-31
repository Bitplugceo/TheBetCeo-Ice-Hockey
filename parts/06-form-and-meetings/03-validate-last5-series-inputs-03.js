/* PART of index.html. */
function applyLast5SeriesAlert(issues) {
  const banner = document.getElementById("last5SeriesAlert");
  let list;
   
  try {
    list = issues || validateLast5SeriesInputs();
  } catch (_e10) {
    list = [];
    if (typeof logDebug === "function") logDebug("validateLast5SeriesInputs failed", _e10);
  }
  if (!Array.isArray(list)) list = [];
   
  if (list.length) {
    document.body.classList.add("ih-last5-alert");
     
    if (banner) {
      banner.classList.add("visible");
       
      banner.textContent = "⚠ LAST-5 INPUT — " + list.length + " field(s) need a look. " + list[0];
    }
     
    if (typeof setStatusText === "function") {
      setStatusText("⚠ Last-5 input validation: " + list.length + " field(s) need a look. " + list[0], "err");
    }
  }   else {
    document.body.classList.remove("ih-last5-alert");
     
    if (banner) {
      banner.classList.remove("visible");
      banner.textContent = "";
    }
    if (/^⚠ Last-5 input validation:/.test(String((document.getElementById("fetchStatus") || {}).textContent || "")) && typeof setStatusText === "function") setStatusText("", "");
  }
  return list;
}
 
function bindLast5SeriesGuards() {
  if (window.__last5SeriesGuardsBound) return;
  window.__last5SeriesGuardsBound = true;
   
  last5SeriesFieldIds().forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () { applyLast5SeriesAlert(); });
    el.addEventListener("change", function () { applyLast5SeriesAlert(); });
  });
}
