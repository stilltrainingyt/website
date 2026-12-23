/* The model finder (the site's own code, step 24). Finder.astro writes every ranked model into
   the page ([data-models]); this shows the ones asked for. A memory ([data-memory], in GB) marks
   each tag: it fits when its download plus a fifth for the conversation is within the memory,
   which is the rule the article explains; it is tight when only the download is; otherwise it is
   too big, and a model with no other tag is hidden. A job ([data-job]) keeps one group, and a name
   ([data-find]) looks through every group. The order ([data-order]) reads the tags that are left.
   A tag's button copies its command. Set up at load and in each page a turn places ("st:placed",
   router.js), as the archives are.

   The models catalogue (step 26, Catalogue.astro) is the same list by family: a row there is in
   several jobs, each with its place ("chat:1 agents:3", or "chat" when it is not ranked), shows
   its place in the job asked for (data-best holds its best one), and can be ordered by name. */
(function(){
  "use strict";
  var FIRST=20, names=window.Intl&&Intl.Collator?new Intl.Collator("en",{numeric:true}).compare:function(a,b){return a<b?-1:a>b?1:0;};
  function finderParts(scope){
    // A name searched for on the home page arrives in the address (step 33).
    var sought=scope===document?new URLSearchParams(location.search).get("find"):null;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-finder]"),function(box){
      var one=function(s){return box.querySelector(s);}, all=function(s,from){return Array.prototype.slice.call((from||box).querySelectorAll(s));};
      var list=one("[data-models]"), find=one("[data-find]"), shownLine=one("[data-shown]"), chapter=one("[data-chapter]");
      var none=one("[data-none]"), more=one("[data-more]"), said=one("[data-said]"), says=function(n){return box.getAttribute("data-"+n);};
      var memory=0, job=one('button[data-job][aria-pressed="true"]').getAttribute("data-job"), order="place", first=+box.getAttribute("data-first")||FIRST, limit=first; // data-first: how many rows to show at first, on the home page
      var rows=all(".mrow").map(function(el,at){
        var jobs={};
        el.getAttribute("data-in").split(" ").forEach(function(j){var p=j.split(":"); jobs[p[0]]=+p[1]||Infinity;});
        return {el:el, at:at, jobs:jobs, best:el.getAttribute("data-best"), name:el.querySelector("h3").textContent, spot:el.querySelector(".mplace"),
          text:el.querySelector("h3").textContent.toLowerCase()+" "+all(".mtag b",el).map(function(b){return b.textContent;}).join(" ").toLowerCase(),
          tags:all(".mtag",el).map(function(t){return {el:t, gb:+t.getAttribute("data-gb"), k:+t.getAttribute("data-k"), score:+t.getAttribute("data-score")||0};})};
      });
      function fit(t){return !memory?"":t.gb*1.2<=memory?"fits":t.gb<=memory?"tight":"big";}
      function best(row,key,least){
        var values=row.tags.filter(function(t){return fit(t)!=="big";}).map(function(t){return t[key];});
        return Math[least?"min":"max"].apply(null,values);
      }
      var ORDERS={
        place:function(a,b){return find.value.trim()||job==="all"?0:a.jobs[job]-b.jobs[job];},
        name:function(a,b){return names(a.name,b.name);},
        size:function(a,b){return best(a,"gb",true)-best(b,"gb",true);},
        window:function(a,b){return best(b,"k")-best(a,"k");},
        score:function(a,b){return best(b,"score")-best(a,"score");}
      };
      function draw(){
        var name=find.value.trim().toLowerCase();
        var asked=rows.filter(function(r){return name?r.text.indexOf(name)>=0:job==="all"||!!r.jobs[job];});
        var kept=asked.filter(function(r){return !memory||r.tags.some(function(t){return fit(t)!=="big";});});
        kept.sort(function(a,b){return ORDERS[order](a,b)||a.at-b.at;});
        // Only the rows on show are placed and marked, at the head of the list, so a press costs
        // the same however long the list is.
        var showing=kept.slice(0,limit), at=list.firstElementChild;
        rows.forEach(function(r){r.show=false;});
        showing.forEach(function(r){r.show=true;});
        rows.forEach(function(r){if(r.el.hidden===r.show)r.el.hidden=!r.show;});
        showing.forEach(function(r,i){
          r.el.classList.toggle("alt",i%2===1);
          if(r.el===at)at=at.nextElementSibling; else list.insertBefore(r.el,at);
          if(r.best!==null){var p=name||job==="all"?+r.best:r.jobs[job]; r.spot.textContent=p&&p<Infinity?p:"–";}
          r.tags.forEach(function(t){
            var f=fit(t);
            if(f){t.el.setAttribute("data-fit",f); t.el.setAttribute("data-says",f==="big"?"":says(f));}
            else{t.el.removeAttribute("data-fit"); t.el.removeAttribute("data-says");}
          });
        });
        shownLine.textContent=says(memory?"counted":"count").replace("{shown}",kept.length).replace("{total}",asked.length).replace("{memory}",memory);
        none.hidden=kept.length>0; more.hidden=kept.length<=limit;
        if(chapter){chapter.hidden=!!name||job==="all"; chapter.setAttribute("href","#job-"+job);}
      }
      function group(attr,pick){
        var buttons=all("button["+attr+"]");
        buttons.forEach(function(b){b.addEventListener("click",function(){
          buttons.forEach(function(o){o.setAttribute("aria-pressed",o===b?"true":"false");});
          pick(b.getAttribute(attr)); limit=first; draw();
        });});
      }
      group("data-memory",function(v){memory=+v;});
      group("data-job",function(v){job=v; find.value="";});
      group("data-order",function(v){order=v;});
      find.addEventListener("input",function(){limit=first; draw();});
      more.addEventListener("click",function(){
        var next=all(".mrow:not([hidden])").length; limit+=first; draw();
        var to=all(".mrow:not([hidden])")[next]; if(to)to.querySelector("a").focus();
      });
      var hush=0;
      function tell(key,command){
        said.textContent=says(key).replace("{command}",command); said.hidden=false;
        clearTimeout(hush); if(key==="copied")hush=setTimeout(function(){said.hidden=true;},4000);
      }
      list.addEventListener("click",function(e){
        var t=e.target.closest("[data-copy]"); if(!t)return;
        var command=t.getAttribute("data-copy");
        if(!navigator.clipboard){tell("uncopied",command);return;}
        navigator.clipboard.writeText(command).then(function(){tell("copied",command);},function(){tell("uncopied",command);});
      });
      one("[data-controls]").hidden=false;
      if(sought)find.value=sought;
      draw();
    });
  }
  finderParts(document); window.addEventListener("st:placed",function(e){finderParts(e.detail);});
})();
