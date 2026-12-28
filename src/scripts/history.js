/* The history pieces' motion (the site's own code, step 44; the pieces are border.css's, history.css's and walk.css's). Borders,
   murals and doorways move with the scroll by themselves, as the stylesheet says; all this does is
   tell each one where on the page it comes into the window (--from) and leaves it (--to). It measures
   them once a page has settled, and again only when the page's size changes, never during a scroll.
   The stylesheet could find the places itself (animation-timeline: view()), but takes the design's
   body for the box that scrolls, and changing the body made every frame of a scroll dearer. A browser
   without such timelines, or with no scripts, shows every piece in its place. */
(function(){
  "use strict";
  if(!window.CSS||!CSS.supports||!CSS.supports("animation-timeline","scroll(root)")||!window.ResizeObserver)return;
  var PIECES=".border i, .mural .view img, .mural .tale, .door", watch=null, near=null, stops=[], later=0, idle=0, eye=null, wait=null;
  function all(q,from){return Array.prototype.slice.call(from.querySelectorAll(q));}
  // The place in the page as laid out: offsets leave out the tilts and turns of the leaves.
  function place(el){var top=0; while(el){top+=el.offsetTop; el=el.offsetParent;} return top;}
  function give(el,from,to,run){
    var was=el.tied; if(was&&was[0]===from&&was[1]===to&&was[2]===run)return;
    el.tied=[from,to,run]; el.style.setProperty("--from",from+"px"); el.style.setProperty("--to",to+"px");
    if(run!==undefined)el.style.setProperty("--run",run+"px"); el.classList.add("tied");
  }
  function tie(){
    if(watch)watch.disconnect(); if(near)near.disconnect();
    var page=document.querySelector("[data-page]:not([hidden]):not(.leaving)"); if(!page)return;
    var walk=!matchMedia("(prefers-reduced-motion:reduce)").matches&&page.querySelector(".walk");
    var pieces=all(PIECES,page).filter(function(el){return !walk||!walk.contains(el);});
    if(!pieces.length&&!walk)return;
    var close=false;   // the walk is measured, and set to move, only once it is near
    watch=new ResizeObserver(function(){
      var tall=document.documentElement.clientHeight, along=close&&measure(walk);   // a phone's own bars sliding away does not change it
      pieces.map(function(el){
        // The picture of the paper not shown has no place of its own, and takes its frame's.
        var box=el.offsetParent?el:el.parentNode, top=place(box);
        return [top-tall,top+box.offsetHeight];
      }).forEach(function(ends,i){give(pieces[i],ends[0],ends[1]);});
      if(along)along();
    });
    watch.observe(page);
    if(!walk)return;
    // As it nears: its places, and its pictures all together, so none is carried in still blank. Until
    // then a turn to the page does none of its work.
    near=new IntersectionObserver(function(seen){
      if(!seen.some(function(e){return e.isIntersecting;}))return;
      near.disconnect(); close=true; open(walk); var along=measure(walk); if(along)along(); all(".walktrack img",walk).forEach(function(img){if(img.offsetParent)img.loading="eager";});
    },{rootMargin:"25% 0px"});
    near.observe(walk);
  }
  // The walk's inside is folded away (content-visibility) while a page turns, as nobody can see it. It
  // is opened once the page has been still a while, so readers and searches have it, or as it nears.
  function open(walk){rest(); walk.querySelector(".walkpin").classList.remove("far");}
  function rest(){clearTimeout(later); if(window.cancelIdleCallback)cancelIdleCallback(idle); if(eye)eye.disconnect(); eye=wait=null;}
  function fold(page){
    rest();
    var walk=page&&page.querySelector(".walk"); if(!walk)return;
    walk.querySelector(".walkpin").classList.add("far");
    function done(){open(walk);}
    eye=new IntersectionObserver(function(seen){if(seen.some(function(e){return e.isIntersecting;}))done();},{rootMargin:"25% 0px"});
    eye.observe(walk);
    wait=function(){
      clearTimeout(later); if(window.cancelIdleCallback)cancelIdleCallback(idle);
      later=setTimeout(function(){if(window.requestIdleCallback)idle=requestIdleCallback(done,{timeout:2000}); else done();},2500);
    };
    wait();
  }
  // The long walk: where it holds and lets go, how far its strip is carried, and where each stop is.
  function measure(walk){
    var pin=walk.querySelector(".walkpin"), track=walk.querySelector(".walktrack"), view=track.parentNode.clientWidth;
    var from=place(walk), down=walk.offsetHeight-pin.offsetHeight, along=track.offsetWidth-view; if(down<=0)return null;
    stops=all("figure",track).map(function(f){return from+down*Math.min(1,Math.max(0,(f.offsetLeft+f.offsetWidth/2-view/2)/along));});
    return function(){
      give(pin,from,from+down,down); give(track,from,from+down,along); give(walk.querySelector(".walkecho"),from,from+down);
      all(".border i",walk).forEach(function(el){give(el,from,from+down);});
      all("[data-stop]",walk).forEach(function(b,i){give(b,i?stops[i]-down*.045:from-pin.offsetHeight,i<stops.length-1?stops[i+1]-down*.045:from+down+pin.offsetHeight);});
    };
  }
  document.addEventListener("click",function(e){
    var stop=e.target.closest("[data-stop]"); if(stop)window.scrollTo({top:stops[+stop.getAttribute("data-stop")],behavior:"smooth"});
  });
  fold(document.querySelector("[data-page]:not([hidden])")); tie();
  // A tap may begin a turn, so it starts the wait again. The page that leaves is shown from its top.
  ["click","popstate"].forEach(function(on){window.addEventListener(on,function(){if(wait)wait();},true);});
  window.addEventListener("st:placed",function(e){
    all(".walk",document).forEach(function(walk){if(!e.detail.contains(walk)&&place(walk)>=window.innerHeight)walk.querySelector(".walkpin").classList.add("far");});
    if(near)near.disconnect(); fold(e.detail);
  });
  // The page that arrives is measured when its turn has ended (0.78 s, router.js).
  window.addEventListener("st:turned",function(){if(watch)watch.disconnect(); setTimeout(tie,850);});
})();
