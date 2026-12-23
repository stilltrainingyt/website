/* The ideas board (the site's own code, step 33, Ideas.astro). A pressed note grows to fill the
   window, the router turns to its page underneath, and the note fades to show it. The growing sheet is a blank
   piece of the note's own paper laid over the page, so only transform and opacity move, and the
   turn, the address and Back stay the router's. Should a turn never end, the sheet clears itself. */
(function(){
  "use strict";
  var sheet=null, turning=false;
  document.addEventListener("click",function(e){
    var note=e.target.closest("[data-idea]"); if(!note||turning||!note.animate||e.ctrlKey||e.metaKey||e.shiftKey)return;
    // The press is held until the window is covered, then given to the router; the page is fetched meanwhile.
    e.preventDefault(); e.stopPropagation(); if(sheet)return;
    fetch(note.href).catch(function(){});
    var r=note.getBoundingClientRect(), s=sheet=document.createElement("div"), full="translate(0px,0px) scale(1,1)";
    s.setAttribute("aria-hidden","true");
    s.style.cssText="position:fixed;inset:0;z-index:59;pointer-events:none;transform-origin:0 0;background:"+getComputedStyle(note).backgroundColor;
    document.body.appendChild(s);
    var grown=s.animate([{transform:"translate("+r.left+"px,"+r.top+"px) scale("+r.width/innerWidth+","+r.height/innerHeight+")"},{transform:full}],
      {duration:420,easing:"cubic-bezier(.2,.8,.3,1)",fill:"forwards"}).finished;
    var placed=new Promise(function(done){window.addEventListener("st:placed",done,{once:true}); setTimeout(done,8000);});
    grown.then(function(){turning=true; note.click(); turning=false; return placed;}).then(function(){
      return s.animate([{opacity:1},{opacity:0}],{duration:280,easing:"ease",fill:"forwards"}).finished;
    }).then(function(){s.remove(); sheet=null;},function(){s.remove(); sheet=null;});
  },true);
})();
