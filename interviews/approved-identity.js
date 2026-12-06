/* Uses the exact editor-approved masthead master when it has been uploaded to the repository. */
(function(){
 'use strict';
 function useApproved(){
  document.querySelectorAll('img[data-vcs-approved-src]').forEach(img=>{
   const url=img.getAttribute('data-vcs-approved-src');
   if(!url)return;
   const probe=new Image();
   probe.onload=()=>{img.src=url;img.removeAttribute('data-vcs-approved-src');};
   probe.src=url;
   const faviconUrl=url.replace('VCS_Original_Masthead_Crop.png','VCS_Favicon.ico');
   fetch(faviconUrl,{method:'HEAD',cache:'no-cache'}).then(response=>{
     if(!response.ok)return;
     document.querySelectorAll('link[rel~="icon"]').forEach(link=>{
       link.href=faviconUrl;
       link.type='image/x-icon';
     });
   }).catch(()=>{});
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',useApproved,{once:true});
 else useApproved();
})();