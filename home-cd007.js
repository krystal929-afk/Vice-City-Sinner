/* home-cd007.js · Front page only. Compact, accessible section menu on small screens.
   Progressive enhancement: without this script the full section nav stays visible. */
(function(){
 "use strict";
 var btn=document.querySelector(".cd7-nav-toggle");
 var nav=document.getElementById("site-sections");
 if(!btn||!nav)return;
 document.documentElement.classList.add("cd7-js");
 btn.hidden=false;
 function set(open){
  btn.setAttribute("aria-expanded",open?"true":"false");
  nav.classList.toggle("cd7-open",open);
 }
 btn.addEventListener("click",function(){set(btn.getAttribute("aria-expanded")!=="true")});
 document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&btn.getAttribute("aria-expanded")==="true"){set(false);btn.focus()}
 });
})();
