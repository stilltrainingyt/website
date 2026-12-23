/* The design's page router from design-reference/ (the same script in both files), shared by
   both editions. Its page-showing code is as written; the parts that turned pages by #hash give
   way to the site's addresses (your decision, step 4): the block marked "every page has its own
   address" stands where the design's go function was, a popstate listener where its hashchange
   listener was, and the start-up shows this file's own page. A link to an item's own page turns
   to its address (your decision, step 8), and the episode page's chapters (step 8) and the
   writing page's shelves (step 9) are found in each page that has them. tests/visual/port.ts
   lists every difference from the design, with allowed change 1. */

(function(){
  "use strict";
  var reduce=false;
  var pages={}, current=null, pendingThen=null;
  Array.prototype.forEach.call(document.querySelectorAll("[data-page]"),function(p){pages[p.getAttribute("data-page")]=p;});
  var navs=Array.prototype.slice.call(document.querySelectorAll(".tabs [data-route],.pnav [data-route],.dock [data-route]"));
  var GROUP={episode:"episodes",article:"writing",missing:""};
  function paint(name){var g=GROUP.hasOwnProperty(name)?GROUP[name]:name;
    navs.forEach(function(n){n.setAttribute("aria-current",n.getAttribute("data-route")===g?"true":"false");});}
  function jump(id){var el=document.getElementById(id); if(el)el.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});}
  function show(name,then){
    if(!pages[name])name="missing";
    if(name===current){ if(then)jump(then); return; }
    var inn=pages[name], out=current?pages[current]:null;
    window.scrollTo(0,0);
    inn.hidden=false;
    if(out){
      if(reduce){out.hidden=true;}
      else{
        out.classList.add("leaving");
        setTimeout(function(){out.hidden=true; out.classList.remove("leaving");},620);
        inn.classList.remove("arriving"); void inn.offsetWidth; inn.classList.add("arriving");
        setTimeout(function(){inn.classList.remove("arriving");},780);
      }
    }
    current=name; paint(name);
    window.dispatchEvent(new Event("scroll")); requestAnimationFrame(function(){window.dispatchEvent(new Event("resize"));});
    if(then)setTimeout(function(){jump(then);},reduce?0:480);
  }
  /* ---- every page has its own address (the site's own code, step 4) ---- */
  // A turn fetches the next page's file, places its page next to the current one, lets show()
  // above play the leaving and arriving turns, then updates the address bar. The page that left
  // goes once it has turned out, and any video player with it. Pages turned in announce
  // themselves ("st:placed") so the editions' scripts can find their parts, and every turn
  // announces itself once ("st:turned") for the comments and the visit count.
  // Step 16 (your decision): a turn still waiting after 0.3 s shows the loader (#turning) until
  // it ends. A turn that cannot reach the site, or that the site answers with a server error,
  // turns to the torn-out page telling so, from the page's own template (#trouble-offline,
  // #trouble-server), at the address it was going to, so "Try again" ([data-retry]) or Back
  // tries that address once more. Any other failure loads the address normally instead.
  var shownAt=location.pathname, turns=0, slow=0, turning=document.getElementById("turning");
  // A project's own page (step 19) lights up Projects.
  GROUP.project="projects";
  // The laptop check (step 29) lights up Models.
  GROUP.laptop="models";
  // The size study (step 31) lights up Projects.
  GROUP.study="projects";
  // An idea's page (step 33) lights up Home.
  GROUP.idea="home";
  if("scrollRestoration" in history)history.scrollRestoration="manual";
  function addressOf(route){return route==="home"?"/":"/"+route+"/";}
  function go(route,then){turn(addressOf(route),then,true);}
  function waiting(on){clearTimeout(slow); if(!turning)return; if(on)slow=setTimeout(function(){
    Array.prototype.forEach.call(turning.querySelectorAll("img[data-src]"),function(img){img.src=img.getAttribute("data-src"); img.removeAttribute("data-src");});
    turning.hidden=false;
  },300); else turning.hidden=true;}
  function trouble(kind,address,push){
    var tpl=document.getElementById("trouble-"+kind);
    if(!tpl){if(push)location.assign(address); else location.reload(); return;}
    // No page of the site is shown now, so a turn to any address, the one that left included, fetches it.
    if(push)history.pushState(null,"",address);
    shownAt=null;
    if(current===kind)return;
    var left=pages[current], leftName=current, page=document.createElement("div");
    page.className="page"; page.setAttribute("data-page",kind); page.hidden=true;
    page.appendChild(tpl.content.cloneNode(true));
    left.after(page); pages[kind]=page;
    window.dispatchEvent(new CustomEvent("st:placed",{detail:page}));
    show(kind,null);
    document.title=tpl.getAttribute("data-title");
    setTimeout(function(){left.remove(); if(pages[leftName]===left)delete pages[leftName];},620);
  }
  function turn(address,then,push){
    var n=++turns;
    if(address===shownAt){waiting(false); show(current,then);return;}
    waiting(true);
    fetch(address).catch(function(){
      var e=new Error("unreachable"); e.trouble="offline"; throw e;
    }).then(function(r){
      if(r.status>=500){var e=new Error("status "+r.status); e.trouble="server"; throw e;}
      if(!r.ok&&r.status!==404)throw new Error("status "+r.status);
      return r.text().then(function(html){return {html:html,address:new URL(r.url).pathname};});
    }).then(function(got){
      if(n!==turns)return;
      waiting(false);
      var doc=new DOMParser().parseFromString(got.html,"text/html"), found=doc.querySelector("[data-page]");
      var name=found&&found.getAttribute("data-page"), left=pages[current], leftName=current;
      if(!name||name===current)throw new Error("no other page at "+address);
      var page=document.importNode(found,true); page.hidden=true;
      left.after(page); pages[name]=page;
      window.dispatchEvent(new CustomEvent("st:placed",{detail:page}));
      show(name,then);
      document.title=doc.title;
      if(push)history.pushState(null,"",got.address);
      shownAt=got.address;
      setTimeout(function(){left.remove(); if(pages[leftName]===left)delete pages[leftName];},620);
      window.dispatchEvent(new CustomEvent("st:turned",{detail:{page:name,address:got.address}}));
    }).catch(function(e){
      if(n!==turns)return;
      waiting(false);
      if(e&&e.trouble){trouble(e.trouble,address,push);return;}
      if(push)location.assign(address); else location.reload();
    });
  }
  document.addEventListener("click",function(e){
    var t=e.target.closest("[data-retry]"); if(!t)return;
    e.preventDefault(); turn(location.pathname,null,false);
  });
  /* ---- end of the addresses ---- */
  window.stGo=function(r){go(r);};
  document.addEventListener("click",function(e){
    var t=e.target.closest("[data-route]"); if(!t)return;
    e.preventDefault(); var a=t.getAttribute("href");
    if(a&&a.charAt(0)==="/")turn(a,t.getAttribute("data-then"),true); else go(t.getAttribute("data-route"),t.getAttribute("data-then"));
  });
  window.addEventListener("popstate",function(){if(location.pathname!==shownAt)turn(location.pathname,null,false);});
  Object.keys(pages).forEach(function(k){pages[k].hidden=true;});
  var start=(location.hash||"").slice(1);
  show(Object.keys(pages)[0],start&&document.getElementById(start)?start:null);

  /* episode chapters */
  function chapterParts(scope){
  var pbar=scope.querySelector("#pbar"), ptc=scope.querySelector("#ptc");
  function secs(t){var p=t.split(":");return (+p[0])*60+(+p[1]);}
  Array.prototype.forEach.call(scope.querySelectorAll(".chap"),function(c,i,all){
    c.addEventListener("click",function(){
      Array.prototype.forEach.call(all,function(o){o.classList.toggle("on",o===c);});
      var t=c.getAttribute("data-t"); ptc.textContent=t+" / 13:45";
      pbar.style.setProperty("--at",(secs(t)/secs("13:45")*100).toFixed(1)+"%");
    });
  });
  }
  chapterParts(document); window.addEventListener("st:placed",function(e){chapterParts(e.detail);});
  /* writing shelves */
  function shelfParts(scope){
  var items=Array.prototype.slice.call(scope.querySelectorAll("#alist .aitem")), empty=scope.querySelector("#aempty");
  var cf=Array.prototype.slice.call(scope.querySelectorAll("[data-cat-filter]"));
  cf.forEach(function(b){b.addEventListener("click",function(){
    var k=b.getAttribute("data-cat-filter"), n=0;
    cf.forEach(function(o){o.setAttribute("aria-pressed",o===b?"true":"false");});
    items.forEach(function(it){var on=k==="all"||it.getAttribute("data-cat")===k; it.hidden=!on; if(on)n++;});
    empty.hidden=n>0;
  });});
  }
  shelfParts(document); window.addEventListener("st:placed",function(e){shelfParts(e.detail);});
})();
