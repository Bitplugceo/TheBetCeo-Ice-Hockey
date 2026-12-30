/* PART of index.html. */
function ihAutoMissingLabels(ids) {
const L = {};
IH_SPORTY_BET_FIELDS.forEach(function(f) {
L[f[1]] = f[2];
});
L.handicapMarket = "FT handicap";
return ids.map(function(id) {
return L[id] || id;
});
}
function ihAutoNotInFeed(missing, inv) {
return missing.filter(function(id) {
return !(IH_AUTO_FIELD_MARKET_IDS[id] || []).some(function(m) {
return inv.ids[m] > 0;
});
});
}
function ihAutoParseDiag(missing, markets, inv) {
const rows = [];
missing.forEach(function(id) {
const need = IH_AUTO_FIELD_MARKET_IDS[id];
if (!need) return;
need.forEach(function(mid) {
if (!(inv.ids[mid] > 0)) return;
const ms = (markets || []).filter(function(m) {
return m && String(m.id) === mid;
}).slice(0, 2);
rows.push({
field: id,
marketId: mid,
sample: ms.map(function(m) {
return {
desc: String(m.desc || "").slice(0, 60),
specifier: m.specifier,
status: m.status,
outcomes: (m.outcomes || []).slice(0, 3).map(function(o) {
return {
id: o.id,
desc: String(o.desc || "").slice(0, 40),
status: o.status,
isActive: o.isActive
};
})
};
})
});
});
});
return rows;
}
/* LOCKED INPUT ihAutoLinesShowTag: owner order, do not change. */
function ihAutoLinesShowTag() {
try {
const tag = document.getElementById("mAutoTag");
if (tag) {
tag.textContent = "✅ Auto-filled";
tag.style.display = "inline";
}
} catch (_e) {}
}
/* END LOCKED INPUT */
