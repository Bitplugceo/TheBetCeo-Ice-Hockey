/* PART of index.html. */
function ihRequestRun() {
  g_ihShown = null; g_ihRunFor = window.__ihMatchGen || 0;
  const L = g_ihLoading, id = ++g_ihRunQueued;
  if (!L || L.gen !== (window.__ihMatchGen || 0)) return ihRunFresh();
  const t = document.getElementById("results");
  if (t) { t.innerHTML = '<tr><td colspan="5"><span class="spinner"></span>Predicting as soon as the last 5 are in…</td></tr>'; t.style.display = "table"; }
  return Promise.race([L.p.catch(() => null), new Promise((res) => setTimeout(res, IH_RUN_WAIT_MS))]).then(() => {
    if (id !== g_ihRunQueued || L.gen !== (window.__ihMatchGen || 0)) return false;
    if (t && t.querySelector(".spinner")) resetResultsTable();
    return ihRunFresh();
  });
}
window.ihRequestRun = ihRequestRun;
