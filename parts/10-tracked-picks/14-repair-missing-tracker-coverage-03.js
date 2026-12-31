/* PART of index.html. */
function withTrackerCacheBust(url) {
   
  try {
    const u = new URL(url, window.location.href);
    u.searchParams.set("_build", APP_BUILD_VERSION);
    u.searchParams.set("_ts", String(Date.now()));
    return u.toString();
  } catch (err) {
    const joiner = String(url).includes("?") ? "&" : "?";
     
    return (
      String(url) +
      joiner +
      "_build=" +
      encodeURIComponent(APP_BUILD_VERSION) +
      "&_ts=" +
      Date.now()
    );
  }
}

 
 
async function fetchTrackerJson(url, options = {}, timeoutMs = TRACKER_NETWORK_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const method = String(options?.method || "GET").toUpperCase();
  const joiner = url.includes("?") ? "&" : "?";
  let finalUrl = url + `${joiner}user=${encodeURIComponent(getTrackerUserKey())}`;
   
  if (method === "GET") {
    finalUrl = withTrackerCacheBust(finalUrl);
  }
   
  try {
    let res;
     
    try {
       
      res = await fetch(finalUrl, {
        ...options,
        cache: "no-store",
        signal: ctrl.signal,
      });
    } catch (fetchErr) {
       
      if (fetchErr.name === "DataCloneError" || String(fetchErr).includes("clone")) {
         
        res = await fetch(finalUrl, {
          ...options,
          cache: "no-store",
        });
      }   else {
        throw fetchErr;
      }
    }
    const text = await res.text();
    let data = null;
     
    try {
      data = text ? JSON.parse(text) : null;
    } catch (err) {
      if (res.ok) throw new Error("Tracker returned invalid JSON");
    }
    return { res, data };
  } finally {
    clearTimeout(timer);
  }
}
