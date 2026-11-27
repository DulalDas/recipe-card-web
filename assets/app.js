(function(){
'use strict';
var $=function(i){return document.getElementById(i)},R=window.Recipe,rec=null,base=0,factor=1,wake=null;
var SAMPLE='Fluffy Pancakes\nServes 4\nIngredients\n1 1/2 cups all-purpose flour\n3 1/2 tsp baking powder\n1 tbsp sugar\n1/4 tsp salt\n1 1/4 cups milk\n1 egg\n3 tbsp melted butter\nInstructions\nMix the flour, baking powder, sugar and salt in a large bowl.\nWhisk the milk, egg and butter together, then pour into the dry mix and stir until just combined.\nHeat a lightly oiled pan over medium heat and pour in 1/4 cup batter per pancake.\nCook until bubbles form, flip, and cook until golden. Serve warm.';
function note(el,t,c){el.hidden=false;el.className='msg'+(c?' '+c:'');el.textContent=t}
function li(text,check){
  var l=document.createElement('li'),s=document.createElement('span');s.textContent=text;
  if(check){var c=document.createElement('input');c.type='checkbox';c.setAttribute('aria-label','Done');c.onchange=function(){l.classList.toggle('done',c.checked)};l.appendChild(c)}
  l.appendChild(s);return l;
}
function chip(t){var c=document.createElement('span');c.className='chip';c.textContent=t;return c}
function renderIngredients(){var ul=$('ing');ul.textContent='';rec.ingredients.forEach(function(i){ul.appendChild(li(R.scaleLine(i,factor),true))})}
function renderServings(){
  $('srv').textContent=base?Math.round(base*factor*10)/10+' servings':'Scale: x'+(Math.round(factor*100)/100);
  renderIngredients();
}
function show(r){
  rec=r;base=R.servings(r.yield);factor=1;
  $('title').textContent=r.name;$('src').textContent=r.source||'';
  var im=$('img');im.hidden=true;im.removeAttribute('src');
  if(/^https?:\/\//i.test(r.image||'')){im.src=r.image;im.onload=function(){im.hidden=false};im.onerror=function(){im.hidden=true}}
  var m=$('meta');m.textContent='';
  if(r.prep)m.appendChild(chip('Prep '+r.prep));if(r.cook)m.appendChild(chip('Cook '+r.cook));if(r.total)m.appendChild(chip('Total '+r.total));
  if(r.yield&&!base)m.appendChild(chip('Yield '+r.yield));
  var st=$('steps');st.textContent='';r.steps.forEach(function(s){st.appendChild(li(s,false))});
  renderServings();$('card').hidden=false;$('card').scrollIntoView({behavior:'smooth',block:'start'});
}
function make(){
  var r=R.parse($('paste').value);
  if(!r){note($('msg'),'Could not find a recipe in that. Include a title line, an "Ingredients" heading and a "Steps" or "Instructions" heading, or paste the page source.','err');$('card').hidden=true;return}
  $('msg').hidden=true;show(r);
}
function step(d){
  if(!rec)return;
  if(base){var n=Math.max(1,Math.round(base*factor)+d);factor=n/base}
  else factor=Math.max(.25,Math.round((factor+d*.5)*100)/100);
  renderServings();
}
$('make').onclick=make;$('sample').onclick=function(){$('paste').value=SAMPLE;make()};
$('plus').onclick=function(){step(1)};$('minus').onclick=function(){step(-1)};$('reset').onclick=function(){factor=1;renderServings()};
$('print').onclick=function(){window.print()};
$('copy').onclick=function(){var t=R.toText(rec,factor,base);(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){note($('msg2'),'Copied.','ok')},function(){note($('msg2'),'Copy is blocked by your browser. Use Download .txt instead.','err')})};
$('txt').onclick=function(){var b=new Blob([R.toText(rec,factor,base)],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(rec.name.replace(/[^\w\- ]+/g,'').trim().slice(0,60)||'recipe')+'.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},3000)};
$('cook').onclick=async function(){
  if(wake){try{await wake.release()}catch(e){}wake=null;$('cook').textContent='Cooking mode (screen stays on)';note($('msg2'),'Cooking mode off.');return}
  if(!navigator.wakeLock){note($('msg2'),'Your browser cannot keep the screen on. Change the screen timeout in your device settings.','err');return}
  try{wake=await navigator.wakeLock.request('screen');$('cook').textContent='Cooking mode ON (tap to stop)';note($('msg2'),'The screen will stay on while this page is open.','ok');wake.addEventListener('release',function(){wake=null;$('cook').textContent='Cooking mode (screen stays on)'})}
  catch(e){note($('msg2'),'Could not keep the screen on.','err')}
};
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&$('cook').textContent.indexOf('ON')>=0&&!wake&&navigator.wakeLock)navigator.wakeLock.request('screen').then(function(w){wake=w}).catch(function(){})});
// bookmarklet: reads JSON-LD from the page the user is looking at and opens this tool with it in the URL hash
var here=location.href.split('#')[0];
var bm="javascript:(function(){function f(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){for(var i=0;i<n.length;i++){var r=f(n[i]);if(r)return r}return}var t=n['@type'];if(t&&[].concat(t).some(function(x){return /recipe$/i.test(x)}))return n;if(n['@graph'])return f(n['@graph'])}var r;document.querySelectorAll('script[type=\"application/ld+json\"]').forEach(function(s){if(!r)try{r=f(JSON.parse(s.textContent))}catch(e){}});if(!r){alert('No recipe data found on this page. Copy the recipe text and paste it into Recipe Clean Card instead.');return}var j=JSON.stringify(r);r=null;var w=window.open('"+here+"#j='+encodeURIComponent(j),'_blank');if(!w)location.href='"+here+"#j='+encodeURIComponent(j)})();";
$('bm').setAttribute('href',bm);$('bm').onclick=function(e){e.preventDefault();note($('msg'),'Drag this button up to your bookmarks bar. Do not click it here.')};
function fromHash(){
  var m=location.hash.match(/^#j=(.*)$/);if(!m)return;
  try{var r=R.fromJsonLd(JSON.parse(decodeURIComponent(m[1])));
    if(r){r.source='Imported from the page you were viewing';show(r);history.replaceState(null,'',location.pathname)}
    else note($('msg'),'That page had no readable recipe data.','err')}
  catch(e){note($('msg'),'The imported recipe data was damaged.','err')}
}
window.addEventListener('hashchange',fromHash);fromHash();
})();
