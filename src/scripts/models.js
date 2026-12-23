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
   its place in the job asked for (data-best holds its best one), and can be ordered by name.
   Since step 34 it can also be asked for a family ([data-family]), for abilities ([data-can],
   each one more to have) and for models side by side ([data-compare], at the end). */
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
        var family=el.getAttribute("data-of")||"";
        return {el:el, at:at, jobs:jobs, family:family, can:(el.getAttribute("data-does")||"").split(" "), pulls:+el.getAttribute("data-pulls")||0, best:el.getAttribute("data-best"), name:el.querySelector("h3").textContent, spot:el.querySelector(".mplace"),
          text:el.querySelector("h3").textContent.toLowerCase()+" "+all(".mtag b",el).map(function(b){return b.textContent;}).join(" ").toLowerCase()+(family?" "+el.querySelector(".mwho").textContent.toLowerCase():""),
          tags:all(".mtag",el).map(function(t){return {el:t, gb:+t.getAttribute("data-gb"), k:+t.getAttribute("data-k"), score:+t.getAttribute("data-score")||0,
            mac:t.hasAttribute("data-mac")?{gb:+t.getAttribute("data-mac-gb"), size:t.getAttribute("data-mac"), pcGb:+t.getAttribute("data-gb"), pc:t.querySelector("[data-download]").textContent}:null};})};
      });
      function fit(t){return !memory?"":t.gb*1.2<=memory?"fits":t.gb<=memory?"tight":"big";}
      function best(row,key,least){
        var values=row.tags.filter(function(t){return fit(t)!=="big";}).map(function(t){return t[key];});
        return Math[least?"min":"max"].apply(null,values);
      }
      var ORDERS={
        place:function(a,b){return find.value.trim()||job==="all"?0:a.jobs[job]-b.jobs[job];},
        name:function(a,b){return names(a.name,b.name);},
        family:function(a,b){return names(a.family,b.family)||b.pulls-a.pulls;},
        pulls:function(a,b){return b.pulls-a.pulls;},
        size:function(a,b){return best(a,"gb",true)-best(b,"gb",true);},
        window:function(a,b){return best(b,"k")-best(a,"k");},
        score:function(a,b){return best(b,"score")-best(a,"score");}
      };
      var family="", can=[], clear=one("[data-clear]"), kins=all("button[data-family]").map(function(b){return {el:b, name:b.getAttribute("data-family"), size:b.querySelector("[data-size]")};});
      // Each family says how many of its models the other choices leave, and goes when none are:
      // worked out only while the list of families is open, as it is over a hundred buttons.
      var fold=kins.length&&kins[0].el.closest("details"), countKins=null;
      if(fold)fold.addEventListener("toggle",function(){if(fold.open&&countKins)countKins();});
      function room(r){return !memory||r.tags.some(function(t){return fit(t)!=="big";});}
      function draw(){
        // Every word typed has to be somewhere in the row, in any order.
        var name=find.value.trim().toLowerCase(), typed=name.split(/\s+/);
        var able=rows.filter(function(r){
          return (name?typed.every(function(w){return r.text.indexOf(w)>=0;}):job==="all"||!!r.jobs[job])&&can.every(function(c){return r.can.indexOf(c)>=0;});
        });
        var asked=able.filter(function(r){return !family||r.family===family;}), kept=asked.filter(room);
        if(kins.length){
          clear.hidden=!(name||family||can.length||memory||job!=="all");
          countKins=function(){
            var left={}; able.filter(room).forEach(function(r){left[r.family]=(left[r.family]||0)+1;});
            kins.forEach(function(k){
              if(!k.name)return;
              var n=String(left[k.name]||0), off=n==="0"&&k.name!==family;
              if(k.size.textContent!==n)k.size.textContent=n;
              if(k.el.hidden!==off)k.el.hidden=off;
            });
          };
          if(fold.open)countKins();
        }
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
        if(side)side.draw();
        if(chapter){chapter.hidden=!!name||job==="all"; chapter.setAttribute("href","#job-"+job);}
      }
      // Chooses the one button of a row that has this value.
      function press(attr,value){
        all("button["+attr+"]").forEach(function(o){o.setAttribute("aria-pressed",o.getAttribute(attr)===value?"true":"false");});
      }
      function group(attr,pick){
        all("button["+attr+"]").forEach(function(b){b.addEventListener("click",function(){
          press(attr,b.getAttribute(attr));
          pick(b.getAttribute(attr)); limit=first; draw();
        });});
      }
      group("data-memory",function(v){memory=+v;});
      group("data-job",function(v){job=v; find.value="";});
      group("data-order",function(v){order=v;});
      // On a Mac some tags are another download, so their size, and what it fits, change with it.
      group("data-machine",function(v){
        rows.forEach(function(r){
          r.tags.forEach(function(t){
            if(!t.mac)return;
            var other=t.mac; t.gb=v==="mac"?other.gb:other.pcGb; t.el.querySelector("[data-download]").textContent=v==="mac"?other.size:other.pc;
          });
        });
      });
      group("data-family",function(v){family=v;});
      all("button[data-can]").forEach(function(b){b.addEventListener("click",function(){
        var c=b.getAttribute("data-can"), i=can.indexOf(c);
        if(i<0)can.push(c); else can.splice(i,1);
        b.setAttribute("aria-pressed",i<0?"true":"false"); limit=first; draw();
      });});
      if(clear)clear.addEventListener("click",function(){
        memory=0; job="all"; family=""; can=[]; find.value=""; limit=first;
        press("data-memory","0"); press("data-job","all"); press("data-family",""); press("data-can","");
        draw(); find.focus();
      });
      find.addEventListener("input",function(){limit=first; draw();});
      more.addEventListener("click",function(){
        var next=all(".mrow:not([hidden])").length; limit+=first; draw();
        var to=all(".mrow:not([hidden])")[next]; if(to)to.querySelector("a").focus();
      });
      var hush=0;
      function tell(key,command,line){
        said.textContent=(line||says(key)).replace("{command}",command); said.hidden=false;
        clearTimeout(hush); if(key.indexOf("un")!==0)hush=setTimeout(function(){said.hidden=true;},4000);
      }
      list.addEventListener("click",function(e){
        var kin=e.target.closest("[data-kin]");
        // A row's family, pressed again, lets every family back.
        if(kin){var of=kin.getAttribute("data-kin"); family=family===of?"":of; press("data-family",family); limit=first; draw(); return;}
        copy(e);
      });
      function copy(e){
        var t=e.target.closest("[data-copy]"); if(!t)return;
        var command=t.getAttribute("data-copy");
        if(!navigator.clipboard){tell("uncopied",command);return;}
        navigator.clipboard.writeText(command).then(function(){tell("copied",command);},function(){tell("uncopied",command);});
      }
      // Side by side (step 34): up to MOST models, each at one of its sizes, in a table filled from
      // their rows. The models are kept in the address (?compare=qwen4,gemma4), so it can be shared.
      var side=one("[data-compare]")&&beside(one("[data-compare]"));
      function beside(area){
        var MOST=4, USUAL=16, picks=[], open=false, seen=false, tray=one("[data-tray]"), see=one("[data-see]"), head=area.querySelector("h3"), word=function(n){return area.getAttribute("data-"+n);};
        var make=function(tag,text,name){var el=document.createElement(tag); if(text)el.textContent=text; if(name)el.className=name; return el;};
        var part=function(row,s){var el=row.el.querySelector(s); return el?el.textContent:"";};
        // The size asked for, else the largest that fits the memory, else the smallest there is. The
        // sizes stand in the order of their PC downloads, which on a Mac can be out of step.
        function tagOf(p){
          var fitting=p.row.tags.filter(function(t){return t.gb*1.2<=(memory||USUAL);});
          return p.tag||fitting[fitting.length-1]||p.row.tags[0];
        }
        var CELLS={
          name:function(p){
            var cell=make("th"), off=make("button",word("remove"),"mini");
            cell.scope="col"; cell.appendChild(make("b",p.row.name)); cell.appendChild(make("span",part(p.row,"[data-kin]"),"small"));
            off.type="button"; off.setAttribute("data-off",p.row.name); off.setAttribute("aria-label",word("remove")+" "+p.row.name); cell.appendChild(off);
            return cell;
          },
          size:function(p,t){
            var cell=make("td"), box=make("div","","msizes");
            p.row.tags.forEach(function(o,i){
              var full=o.el.querySelector("b").textContent, b=make("button",full.split(":")[1]||full,"mini");
              b.type="button"; b.setAttribute("aria-pressed",o===t?"true":"false"); b.setAttribute("aria-label",full); b.setAttribute("data-size-of",p.row.name); b.setAttribute("data-at",i); box.appendChild(b);
            });
            cell.appendChild(box); return cell;
          },
          download:function(p,t){return make("td",t.el.querySelector("span").textContent.split(" · ")[0]);},
          need:function(p,t){
            var cell=make("td",word("need").replace("{need}",Math.ceil(t.gb*1.2))), f=fit(t);
            if(f==="fits"||f==="tight")cell.appendChild(make("span",says(f),"small"));
            return cell;
          },
          window:function(p,t){return make("td",t.el.querySelector("span").textContent.split(" · ")[1]);},
          score:function(p,t){return make("td",t.score?String(t.score):"–");},
          jobs:function(p){return make("td",part(p.row,"[data-jobs]"));},
          can:function(p){return make("td",part(p.row,"[data-abilities]")||word("none"));},
          pulls:function(p){return make("td",p.row.pulls.toLocaleString("en"));},
          about:function(p){return make("td",part(p.row,"[data-about]"));},
          command:function(p,t){
            var cell=make("td"), b=make("button","","mtag"), command=t.el.getAttribute("data-copy");
            b.type="button"; b.setAttribute("data-copy",command); b.appendChild(make("b",command)); cell.appendChild(b); return cell;
          }
        };
        // What is best in a line, marked when the models differ in it.
        var BEST={need:function(t){return -t.gb;}, window:function(t){return t.k;}, score:function(t){return t.score;}};
        function draw(){
          area.hidden=!open||!picks.length;
          if(area.hidden)return;
          var tags=picks.map(tagOf);
          area.querySelector("table").style.setProperty("--beside",picks.length);
          all("tr[data-line]",area).forEach(function(line){
            var id=line.getAttribute("data-line"), values=BEST[id]?tags.map(BEST[id]):[], top=Math.max.apply(null,values), low=Math.min.apply(null,values);
            while(line.children.length>1)line.removeChild(line.lastElementChild);
            picks.forEach(function(p,i){
              var cell=CELLS[id](p,tags[i]);
              if(top>low&&values[i]===top){cell.classList.add("mbest"); cell.appendChild(make("span",line.getAttribute("data-best"),"small"));}
              line.appendChild(cell);
            });
          });
        }
        function change(quiet){
          var chosen=picks.map(function(p){return p.row.name;});
          if(!picks.length)open=false;
          rows.forEach(function(r){
            var b=r.el.querySelector("[data-pick]"), on=chosen.indexOf(r.name)>=0?"true":"false";
            if(b.getAttribute("aria-pressed")!==on)b.setAttribute("aria-pressed",on);
          });
          tray.hidden=seen||!picks.length; see.disabled=picks.length<2;
          one("[data-chosen]").textContent=word(picks.length<2?"one":"some").replace("{names}",chosen.join(", "));
          draw();
          if(quiet)return;
          var at=new URL(location.href);
          at.searchParams.delete("compare");
          var rest=at.searchParams.toString(), asked=(rest?"&":"?")+"compare="+chosen.map(encodeURIComponent).join(",");
          history.replaceState(history.state,"",at.pathname+(rest?"?"+rest:"")+(chosen.length?asked:"")+at.hash);
        }
        function toggle(row){
          var i=picks.map(function(p){return p.row;}).indexOf(row);
          if(i>=0)picks.splice(i,1);
          else if(picks.length>=MOST){tell("full","",word("full")); return;}
          else picks.push({row:row, tag:null});
          change();
        }
        // The bar of chosen models steps aside while the comparison itself is on the screen.
        new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting; tray.hidden=seen||!picks.length;}).observe(area);
        var named=function(n){return rows.filter(function(r){return r.name===n;})[0];};
        list.addEventListener("click",function(e){
          var b=e.target.closest("[data-pick]"), row=b&&b.closest(".mrow");
          if(row)toggle(rows.filter(function(r){return r.el===row;})[0]);
        });
        see.addEventListener("click",function(){open=true; draw(); head.focus({preventScroll:true}); head.scrollIntoView({block:"start"});});
        all("[data-drop]").forEach(function(b){b.addEventListener("click",function(){picks=[]; change(); find.focus({preventScroll:true});});});
        area.addEventListener("click",function(e){
          var off=e.target.closest("[data-off]"), size=e.target.closest("[data-size-of]");
          if(off){toggle(named(off.getAttribute("data-off"))); (picks.length?head:find).focus({preventScroll:true}); return;}
          if(size){
            var name=size.getAttribute("data-size-of"), at=+size.getAttribute("data-at"), p=picks.filter(function(q){return q.row.name===name;})[0];
            p.tag=p.row.tags[at]; draw();
            all('[data-size-of="'+name+'"]',area)[at].focus({preventScroll:true}); return;
          }
          if(e.target.closest("[data-share]")){
            var link=location.href, said=function(ok){tell(ok?"linked":"unlinked",link,word(ok?"linked":"unlinked"));};
            if(!navigator.clipboard){said(false);return;}
            navigator.clipboard.writeText(link).then(function(){said(true);},function(){said(false);}); return;
          }
          copy(e);
        });
        // A shared comparison arrives in the address.
        (scope===document&&new URLSearchParams(location.search).get("compare")||"").split(",").map(named).filter(Boolean).slice(0,MOST)
          .forEach(function(row){if(!picks.some(function(p){return p.row===row;}))picks.push({row:row, tag:null});});
        open=picks.length>1; change(true);
        return {draw:draw};
      }
      one("[data-controls]").hidden=false;
      if(sought)find.value=sought;
      draw();
    });
  }
  finderParts(document); window.addEventListener("st:placed",function(e){finderParts(e.detail);});
})();
