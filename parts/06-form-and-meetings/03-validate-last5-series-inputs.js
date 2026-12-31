/* PART of index.html. */
 

 
 




 
 

 
 
 
 
 

 
 


 

 
 

 
 
 

 
 
 
  

 
 
 
 
 

 
 
 

 
 


 



 
 

 


 
 

 
 
 

 

 
 



 
 

 

 
 
function last5SeriesFieldIds() {
   
  const ids = [];
  ["a", "b"].forEach((p) => {
    ["FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4"].forEach((m) => {
      ids.push(p + m + "Scored", p + m + "Allowed");
       
      if (m === "FT" || m === "1H" || m === "2H" || /^Q[1-4]$/.test(m)) {
        ["Home", "Away"].forEach((v) => ids.push(p + m + "Scored" + v, p + m + "Allowed" + v));
      }
    });
  });
  return ids;
}
 

 
 
