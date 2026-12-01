/* The search page's results (the site's own code, step 11). The page arrives with an empty list:
   Pagefind's index is read in the visitor's browser, so nothing searched for leaves the machine.
   This reads the words from the address (?q=), fills the box with them so they can be changed,
   asks Pagefind, and writes each hit into the archive's own list ([data-items]) as an .aitem,
   exactly as the episodes and writing archives draw theirs. Each result carries data-route, so
   the design's router turns to it instead of loading it (its click listener reads [data-route]
   wherever it is, including items added here).

   Every word a visitor reads comes from src/data/search.yaml, carried in data-labels; this file
   holds none of its own. An entry's kind is read from its address, /episodes/ or /writing/, so
   no page needs an extra mark for it. Pagefind wraps the matched words in <mark>, which the
   design has no colour for, so only the excerpt's text is used.

   The index's own entry file is read first. With nothing published it is written empty (see the
   search-index integration in astro.config.mjs), and there is simply nothing to find; only an
   index that cannot be reached at all is a fault, and says so. [data-search] carries where the
   page is in data-state: waiting, working, done or broken. Set up at load and in each page a
   turn places ("st:placed", router.js). */
(function(){
  "use strict";
  var ENTRY="/pagefind/pagefind-entry.json";
  var BUNDLE="/pagefind/pagefind.js";
  var KIND=[{at:"/episodes/",kind:"episode"},{at:"/writing/",kind:"article"}];
  var loading=null;

  // Pagefind's own files, fetched once per visit. Their addresses are held in variables so the
  // build leaves them alone: the index is written after the pages are, and is not there until
  // then. An empty index gives null, which is no entries rather than a fault.
  function bundle(){
    if(!loading)loading=fetch(ENTRY).then(function(r){
      if(!r.ok)throw new Error("the search index is not there: "+r.status);
      return r.json();
    }).then(function(entry){
      var languages=entry&&entry.languages?Object.keys(entry.languages):[];
      return languages.length===0?null:import(BUNDLE);
    });
    return loading;
  }
  function words(){
    var found=/[?&]q=([^&]*)/.exec(location.search);
    if(!found)return "";
    try{return decodeURIComponent(found[1].replace(/\+/g," ")).trim();}catch(e){return "";}
  }
  // Pagefind's excerpt, without the <mark> it wraps the matched words in.
  function plain(html){
    var box=document.createElement("div"); box.innerHTML=html;
    return (box.textContent||"").replace(/\s+/g," ").trim();
  }
  function kindOf(url){
    for(var i=0;i<KIND.length;i++)if(url.indexOf(KIND[i].at)===0)return KIND[i].kind;
    return "";
  }
  // A line from the words file with its {count} and {words} filled in.
  function fill(line,count,asked){
    return line.split("{count}").join(String(count)).split("{words}").join(asked);
  }

  function searchParts(scope){
    Array.prototype.forEach.call(scope.querySelectorAll("[data-search]"),function(box){
      var list=box.querySelector("[data-items]"), said=box.querySelector("[data-said]");
      var empty=box.querySelector("[data-empty]"), field=box.querySelector("input[name=q]");
      var labels;
      try{labels=JSON.parse(box.getAttribute("data-labels"));}catch(e){return;}
      var asked=words();
      if(field&&!field.value)field.value=asked;
      if(!asked){said.textContent=labels.waiting; box.setAttribute("data-state","waiting"); return;}
      said.textContent=labels.working; box.setAttribute("data-state","working");

      bundle().then(function(pagefind){
        // No index yet: nothing is published, so nothing is found.
        if(!pagefind)return [];
        return pagefind.search(asked).then(function(found){
          return Promise.all(found.results.map(function(r){return r.data();}));
        });
      }).then(function(hits){
        // Only an episode's or an article's page is indexed; anything else is left out here too.
        var shown=hits.filter(function(hit){return kindOf(hit.url)!=="";});
        said.textContent=shown.length===0?fill(labels.none,0,asked)
          :shown.length===1?fill(labels.one,1,asked)
          :fill(labels.some,shown.length,asked);
        empty.hidden=shown.length>0;
        shown.forEach(function(hit){
          var kind=labels.kinds[kindOf(hit.url)];
          var item=document.createElement("a");
          item.className="aitem"; item.href=hit.url;
          item.setAttribute("data-route",kindOf(hit.url));
          var chips=document.createElement("div"); chips.className="row";
          var chip=document.createElement("span"); chip.className="chip solid"; chip.textContent=kind.label;
          chips.appendChild(chip);
          var head=document.createElement("h3"); head.textContent=(hit.meta&&hit.meta.title)||kind.label;
          var text=document.createElement("p"); text.textContent=plain(hit.excerpt||"");
          var go=document.createElement("span"); go.className="go"; go.textContent=kind.go+" →";
          item.appendChild(chips); item.appendChild(head); item.appendChild(text); item.appendChild(go);
          list.appendChild(item);
        });
        box.setAttribute("data-state","done");
      }).catch(function(){
        said.textContent=labels.broken; box.setAttribute("data-state","broken");
      });
    });
  }
  searchParts(document); window.addEventListener("st:placed",function(e){searchParts(e.detail);});
})();
