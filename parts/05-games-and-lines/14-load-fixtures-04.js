/* PART of index.html. */
function ihSideWord(word, ctx) {
  var w = String(word == null ? "" : word).toUpperCase();
  if (!ihIsNeutralFixture(ctx)) return w;
  if (w === "HOME") return "TEAM A";
  if (w === "AWAY") return "TEAM B";
  return w;
}
 

 
 
 

 

 
 
function applyVenueRoleVisibility(prefix, role, sectionId = null) {
  const sec = document.getElementById(sectionId || (prefix === "a" ? "aVenueSplitSection" : "bVenueSplitSection"));
  const roleName = prefix === "a" ? "Home" : prefix === "b" ? "Away" : "";
  const markets = ["FT", "1H", "Q1", "Q2", "Q3", "Q4"];
  if (sec) sec.style.display = roleName ? "block" : "none";
   
  markets.forEach((mk) => {
     
    ["Scored", "Allowed"].forEach((metric) => {
       
      ["Home", "Away"].forEach((r) => {
        const el = document.getElementById(prefix + mk + metric + r);
         
        if (el && el.parentElement) {
        const opposite = r !== roleName;
        el.parentElement.style.display = opposite ? "none" : "block";
         
        if (opposite) el.parentElement.hidden = true;
        else el.parentElement.hidden = false;
      }
      });
    });
  });
}
