/* The history pieces' motion (the site's own code, step 44; the pieces are history.css's). Borders,
   murals and doorways move with the scroll by themselves, as the stylesheet says; all this does is
   tell each one where on the page it comes into the window (--from) and leaves it (--to). It measures
   them once a page has settled, and again only when the page's size changes, never during a scroll.
   The stylesheet could find the places itself (animation-timeline: view()), but takes the design's
   body for the box that scrolls, and changing the body made every frame of a scroll dearer. A browser
   without such timelines, or with no scripts, shows every piece in its place. */
(function(){
  "use strict";
  if(!window.CSS||!CSS.supports||!CSS.supports("animation-timeline","scroll(root)")||!window.ResizeObserver)return;
  var PIECES=".border i, .mural .view img, .mural .tale, .door", watch=null;
  function tie(){
    if(watch)watch.disconnect();
    var page=document.querySelector("[data-page]:not([hidden]):not(.leaving)"), pieces=page?Array.prototype.slice.call(page.querySelectorAll(PIECES)):[];
    if(!pieces.length)return;
    watch=new ResizeObserver(function(){
      var tall=document.documentElement.clientHeight;   // a phone's own bars sliding away does not change it
      pieces.map(function(el){
        // The place in the page as laid out: offsets leave out the tilts and turns of the leaves.
        // The picture of the paper not shown has no place of its own, and takes its frame's.
        var box=el.offsetParent?el:el.parentNode, top=0, at=box; while(at){top+=at.offsetTop; at=at.offsetParent;}
        return [top-tall,top+box.offsetHeight];
      }).forEach(function(ends,i){
        var el=pieces[i], was=el.tied; if(was&&was[0]===ends[0]&&was[1]===ends[1])return;
        el.tied=ends; el.style.setProperty("--from",ends[0]+"px"); el.style.setProperty("--to",ends[1]+"px"); el.classList.add("tied");
      });
    });
    watch.observe(page);
  }
  tie();
  // The page that arrives is measured when its turn has ended (0.78 s, router.js).
  window.addEventListener("st:turned",function(){if(watch)watch.disconnect(); setTimeout(tie,850);});
})();
