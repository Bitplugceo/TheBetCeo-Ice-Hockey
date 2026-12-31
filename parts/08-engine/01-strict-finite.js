/* PART of index.html. */
 

 
 
 
 
 
 

 
 
 
 
 
function ihStrictFinite(v) {
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v !== "string") return false;
  const text = v.trim();
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return false;
  return Number.isFinite(Number(text));
}
 

 
 
 


 




 
 

 
 



 

 

 

 
 
