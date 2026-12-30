/* PART of index.html. */

 
 

 
 
 

 

 
 



 

 
 
 

 
 
 



 
 

 
 


 

 
 


 

 
 
 
 
 
 
 

 
 
 

 
 

 
 

 


 
 
 

 
 

 

 
 


 

 
 

 

 
 

 
 

 
 
 
 

 
 
 
 
 
 

 

 
 


 
 
function setTeamInputIntegrityTag(side, stats) {
   
  try {
if (side !== "A" && side !== "B") return;
const id = side === "A" ? "aIntegrityTag" : "bIntegrityTag";
const el = document.getElementById(id);
    if (!el) return;
    const q = stats?.inputIntegrity || null;
    const count = Math.max(0, Math.min(10, Math.floor(Number(q?.completeOverall) || 0)));
if (q?.ok && count >= 10) {
      el.style.display = "inline"; el.style.color = "#2f8f4a";
      el.textContent = "· 10/10 aligned";
    }   else if (q) {
      el.style.display = "inline"; el.style.color = "#d98a00";
      el.textContent = "· " + count + "/10 aligned";
    }   else {
      el.style.display = "none";
    }
  } catch (_eTag) {}
}
