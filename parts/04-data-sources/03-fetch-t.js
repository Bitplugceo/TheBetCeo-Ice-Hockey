/* PART of index.html. */
/* LOCKED INPUT ihFetchT: owner order, do not change. */
function ihFetchT(url, opts, ms) {
var ctrl = typeof AbortController !== "undefined" ? new AbortController : null;
var timeoutMs = Number(ms) || 15e3;
var t = ctrl ? setTimeout(function() {
ctrl.abort();
}, timeoutMs) : null;
var o = Object.assign({}, opts || {});
if (ctrl) o.signal = ctrl.signal;
function _timeoutError() {
var te = new Error("Line feed request timed out (" + Math.round(timeoutMs / 1e3) + "s) - check your connection");
te.ihExpectedNetwork = true;
return te;
}
function _timedBodyReader(res, name) {
var orig = res[name];
if (typeof orig !== "function") return orig;
return function() {
return Promise.resolve().then(function() {
return orig.apply(res, arguments);
}).catch(function(e) {
if (e && e.name === "AbortError") throw _timeoutError();
throw e;
}).finally(function() {
if (t) {
clearTimeout(t);
t = null;
}
});
};
}
return fetch(url, o).then(function(res) {
res.json = _timedBodyReader(res, "json");
res.text = _timedBodyReader(res, "text");
return res;
}).catch(function(e) {
if (t) {
clearTimeout(t);
t = null;
}
if (e && e.name === "AbortError") throw _timeoutError();
throw e;
});
}
/* END LOCKED INPUT */
