/* PART of index.html. Inside ihEdgeLabModule, piece 2 of 3. */
  function registerTab(id, title, fn, after) { extraTabs = extraTabs.filter(function (t) { return t.id !== id; }); extraTabs.push({ id: id, title: title, fn: fn, after: after }); var el = $("ihEdgeLab"); if (el) buildTabs(); }
  function buildTabs() {
    var host = $("elTabs"); if (!host) return;
    var base = [["clv", "CLV"], ["rec", "Records"], ["cal", "Calibration"], ["pause", "Auto-Pause"]].concat(extraTabs.map(function (t) { return [t.id, t.title]; }));
    host.innerHTML = base.map(function (t) { return '<button type="button" data-t="' + t[0] + '">' + esc(t[1]) + "</button>"; }).join("");
  }
  function table(head, rows) {
    return '<div class="el-wrap"><table class="el-tbl"><thead><tr>' + head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  }
  function cls(x) { return x == null ? "" : x > 0 ? " el-pos" : x < 0 ? " el-neg" : ""; }
