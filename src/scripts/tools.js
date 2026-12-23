/* The laptop check (the site's own code, step 29, Laptop.astro). A typed memory goes to the page
   of the largest size within it ([data-laptop] lists the sizes). A result's button shares its
   address through the phone's own share sheet, or copies it where there is none; a model's size
   copies its command. Set up at load and in each page a turn places ("st:placed", router.js). */
(function(){
  "use strict";
  function toolParts(scope){
    var each=function(s,fn,from){Array.prototype.forEach.call((from||scope).querySelectorAll(s),fn);};
    each("[data-laptop]",function(form){
      form.addEventListener("submit",function(e){
        e.preventDefault();
        var asked=parseFloat(form.querySelector("input").value), sizes=form.getAttribute("data-laptop").split(" ").map(Number);
        var size=sizes.filter(function(s){return s<=asked;}).pop()||sizes[0];
        location.assign("/laptop/"+size+"-gb/");
      });
    });
    each("[data-copies]",function(box){
      var said=box.querySelector("[data-said]"), hush=0;
      function tell(words,done){said.textContent=words; said.hidden=false; clearTimeout(hush); if(done)hush=setTimeout(function(){said.hidden=true;},4000);}
      function copy(what,yes,no){
        if(!navigator.clipboard){tell(no,false);return;}
        navigator.clipboard.writeText(what).then(function(){tell(yes,true);},function(){tell(no,false);});
      }
      each("[data-copy]",function(b){b.addEventListener("click",function(){
        var what=b.getAttribute("data-copy");
        copy(what,box.getAttribute("data-copied").replace("{command}",what),box.getAttribute("data-uncopied").replace("{command}",what));
      });},box);
      each("[data-share]",function(b){b.addEventListener("click",function(){
        var link=location.origin+location.pathname, yes=b.getAttribute("data-share"), no=b.getAttribute("data-unshared").replace("{link}",link);
        if(navigator.share&&matchMedia("(pointer:coarse)").matches)navigator.share({title:document.title,url:link}).catch(function(e){if(e.name!=="AbortError")copy(link,yes,no);});
        else copy(link,yes,no);
      });},box);
    });
  }
  toolParts(document); window.addEventListener("st:placed",function(e){toolParts(e.detail);});
})();
