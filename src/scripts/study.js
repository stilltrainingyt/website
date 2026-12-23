/* The size study's chart (the site's own code, step 31, Study.astro). It fetches the study's
   models once its page is open, draws each as a dot (size across on a x10 scale, score up) and
   highlights the ones asked for by memory, type or name. The rest stay, faint, so the shape of the
   whole is always there. The dots are drawn once to a picture and only the mark under the pointer
   is drawn again, so pointing costs little. The picks and the table count only models that could
   still be downloaded. Set up at load and in each page a turn places ("st:placed", router.js). */
(function(){
  "use strict";
  var root=document.documentElement, LO=Math.log10(0.1), HI=Math.log10(150), TOP=55, L=44, R=16, T=26, B=40;
  // The study's straight-line fit: score = 10.496 + 13.812 x log10(billions of parameters).
  var A=10.496, SLOPE=13.812;
  function fits(size,memory){return !memory||size*0.55<=memory*0.8;}
  function studyParts(scope){
    var box=scope.querySelector("[data-study]"); if(!box)return;
    var one=function(s,from){return (from||box).querySelector(s);}, all=function(s){return Array.prototype.slice.call(box.querySelectorAll(s));};
    var cv=one("[data-chart]"), ctx=cv.getContext("2d"), base=document.createElement("canvas"), pen=base.getContext("2d");
    var say=JSON.parse(box.getAttribute("data-words")), models=[], types=[], W=0, H=0, D=1, on=[], picks=[], held=null;
    var memory=+one('[data-memory][aria-pressed="true"]').getAttribute("data-memory"), type=-1, find=one("[data-find]");
    function px(size){return L+(Math.log10(Math.max(size,0.1))-LO)/(HI-LO)*(W-L-R);}
    function py(score){return H-B-score/TOP*(H-T-B);}
    function tok(n){return getComputedStyle(root).getPropertyValue(n).trim();}
    function name(m){var n=m[0].split("/").pop(), most=W<500?26:44; return n.length>most?n.slice(0,most-1)+"…":n;}
    function draw(){
      if(!W)return;
      var ink=tok("--ink"), faint=tok("--ink-3"), rule=tok("--rule"), acc=tok("--accent-text"), leaf=tok("--leaf");
      base.width=cv.width; base.height=cv.height; pen.setTransform(D,0,0,D,0,0);
      pen.font='11px "IBM Plex Mono", ui-monospace, monospace'; pen.lineWidth=1; pen.strokeStyle=rule; pen.fillStyle=faint;
      pen.textAlign="right"; pen.textBaseline="middle";
      for(var s=0;s<=50;s+=10){pen.beginPath(); pen.moveTo(L,py(s)); pen.lineTo(W-R,py(s)); pen.stroke(); pen.fillText(s,L-8,py(s));}
      pen.textAlign="center"; pen.textBaseline="alphabetic";
      [0.1,1,10,100].forEach(function(t){pen.beginPath(); pen.moveTo(px(t),T); pen.lineTo(px(t),H-B); pen.stroke(); pen.fillText(t+"B",px(t),H-B+15);});
      pen.textAlign="left"; pen.fillText(say.up,8,14); pen.textAlign="right"; pen.fillText(say.across,W-R,H-8);
      var lit=new Set(on);
      pen.globalAlpha=.28; pen.fillStyle=faint;
      models.forEach(function(m){if(!lit.has(m))pen.fillRect(px(m[1])-1.5,py(m[2])-1.5,3,3);});
      pen.globalAlpha=.55; pen.fillStyle=acc;
      on.forEach(function(m){pen.fillRect(px(m[1])-2,py(m[2])-2,4,4);});
      pen.globalAlpha=1; pen.strokeStyle=ink; pen.lineWidth=2; pen.setLineDash([7,5]);
      pen.beginPath(); pen.moveTo(px(0.2),py(A+SLOPE*Math.log10(0.2))); pen.lineTo(px(140),py(A+SLOPE*Math.log10(140))); pen.stroke(); pen.setLineDash([]);
      var used=[];
      function tag(words,x,y,left){ // words on a patch of the paper, so dots never run through them
        var w=pen.measureText(words).width, at=left?Math.min(x,W-R-w-4):Math.max(x-w,L+4);
        used.forEach(function(u){if(Math.abs(u.y-y)<18&&at<u.x+u.w+8&&at+w+8>u.x)y=u.y+(y<u.y?-20:20);});
        used.push({x:at,y:y,w:w});
        pen.fillStyle=leaf; pen.globalAlpha=.9; pen.fillRect(at-4,y-9,w+8,18); pen.globalAlpha=1;
        pen.fillStyle=ink; pen.textAlign="left"; pen.textBaseline="middle"; pen.fillText(words,at,y);
      }
      picks.forEach(function(m){
        pen.fillStyle=acc; pen.strokeStyle=leaf; pen.lineWidth=2;
        pen.beginPath(); pen.arc(px(m[1]),py(m[2]),7,0,6.283); pen.fill(); pen.stroke();
        pen.strokeStyle=ink; pen.beginPath(); pen.arc(px(m[1]),py(m[2]),9,0,6.283); pen.stroke();
      });
      if(picks[1])tag(name(picks[1]),px(picks[1][1])-16,py(picks[1][2])-14,false);
      if(picks[0]&&picks[0]!==picks[1])tag(name(picks[0]),px(picks[0][1])+16,py(picks[0][2])+14,true);
      tag(say.line,px(0.2),py(A+SLOPE*Math.log10(0.2))-18,true);
      show();
    }
    function show(){
      ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); ctx.drawImage(base,0,0); ctx.setTransform(D,0,0,D,0,0);
      if(held){ctx.strokeStyle=tok("--ink"); ctx.lineWidth=3; ctx.beginPath(); ctx.arc(px(held[1]),py(held[2]),8,0,6.283); ctx.stroke();}
    }
    function point(e){
      var r=cv.getBoundingClientRect(), x=(e.clientX-r.left)*W/r.width, y=(e.clientY-r.top)*H/r.height, near=null, d=28*28;
      (on.length?on:models).forEach(function(m){var a=px(m[1])-x, b=py(m[2])-y, c=a*a+b*b; if(c<d){d=c; near=m;}});
      if(near===held)return;
      held=near; show();
      one("[data-dot]").textContent=near?say.dot.replace("{name}",near[0]).replace("{size}",near[1]).replace("{score}",near[2].toFixed(1))+(near[4]?"":" · "+say.gone):say.hint;
    }
    function put(id,m){
      var c=one('[data-pick="'+id+'"]');
      one("[data-name]",c).textContent=m[0]; one("[data-size]",c).textContent=m[1]+"B"; one("[data-score]",c).textContent=m[2].toFixed(1);
    }
    function ask(){
      var words=find.value.trim().toLowerCase();
      on=models.filter(function(m){return fits(m[1],memory)&&(type<0||m[3]===type)&&(!words||m[0].toLowerCase().indexOf(words)>=0);});
      var top=on.filter(function(m){return m[4];}).sort(function(a,b){return b[2]-a[2]||a[1]-b[1];});
      var big=top.reduce(function(most,m){return !most||m[1]>most[1]?m:most;},null);
      picks=top.length?[big,top[0]]:[]; held=null; one("[data-dot]").textContent=say.hint;
      one("[data-shown]").textContent=say.shown.replace("{shown}",on.length.toLocaleString("en")).replace("{total}",models.length.toLocaleString("en"));
      one("[data-picks]").hidden=!top.length; one(".mscroll").hidden=!top.length;
      one("[data-picks]").style.display=top.length?"":"none";
      one("[data-gap]").textContent=!top.length?say.none:top[0][2]-big[2]>0?say.gap.replace("{gap}",(top[0][2]-big[2]).toFixed(1)):say.same;
      if(top.length){
        put("biggest",big); put("best",top[0]);
        var body=one("[data-ten]"), heads=Array.prototype.map.call(box.querySelectorAll("thead th"),function(h){return h.textContent;});
        body.textContent="";
        top.slice(0,10).forEach(function(m){
          var tr=document.createElement("tr");
          [m[0],m[1]+"B",m[2].toFixed(1),types[m[3]]].forEach(function(v,i){var td=document.createElement("td"); td.textContent=v; td.setAttribute("data-th",heads[i]); if(!i)td.style.overflowWrap="anywhere"; tr.appendChild(td);});
          body.appendChild(tr);
        });
      }
      draw();
    }
    function size(){
      if(!cv.isConnected||!cv.clientWidth||(cv.clientWidth===W&&cv.clientHeight===H))return;
      D=Math.min(window.devicePixelRatio||1,2); W=cv.clientWidth; H=cv.clientHeight; cv.width=Math.round(W*D); cv.height=Math.round(H*D); draw();
    }
    function group(attr,pick){
      var buttons=all("button["+attr+"]");
      buttons.forEach(function(b){b.addEventListener("click",function(){
        buttons.forEach(function(o){o.setAttribute("aria-pressed",o===b?"true":"false");});
        pick(+b.getAttribute(attr)); ask();
      });});
    }
    fetch(box.getAttribute("data-study")).then(function(r){if(!r.ok)throw new Error("status "+r.status); return r.json();}).then(function(got){
      models=got.models; types=got.types;
      group("data-memory",function(v){memory=v;}); group("data-type",function(v){type=v;});
      find.addEventListener("input",ask);
      cv.addEventListener("pointermove",point); cv.addEventListener("pointerdown",point);
      size(); ask(); new ResizeObserver(size).observe(cv);
      if(document.fonts)document.fonts.ready.then(draw);
      // The paper choice, while this page is the one shown.
      var paper=new MutationObserver(function(){if(cv.isConnected)draw(); else paper.disconnect();});
      paper.observe(root,{attributes:true,attributeFilter:["data-theme"]});
      matchMedia("(prefers-color-scheme:dark)").addEventListener("change",function(){if(cv.isConnected)draw();});
    }).catch(function(){one(".plot").hidden=true;});
  }
  studyParts(document); window.addEventListener("st:placed",function(e){studyParts(e.detail);});
})();
