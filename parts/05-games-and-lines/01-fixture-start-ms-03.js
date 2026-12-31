/* PART of index.html. */
(function () {
  if (typeof document === "undefined") return;
   
  document.addEventListener("DOMContentLoaded", function () {

    var c = document.getElementById("clearBtn");
     
    if (c) c.addEventListener("click", function () {

      document.querySelectorAll("textarea").forEach(function (t) { t.value = ""; });
      ["teamAName", "teamBName"].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ""; });
      window.__ihSeasonInfo = {}; window.__ihH2HInfo = {};
      ["aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "none"; });
    });

  });
})();

 
 

 
 
 

 
