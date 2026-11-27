(function(root){
'use strict';
var FR={'\u00bd':.5,'\u2153':1/3,'\u2154':2/3,'\u00bc':.25,'\u00be':.75,'\u215b':.125,'\u215c':.375,'\u215d':.625,'\u215e':.875,'\u2155':.2,'\u2159':1/6};
var FRC='[\u00bd\u2153\u2154\u00bc\u00be\u215b\u215c\u215d\u215e\u2155\u2159]';
var NUM='(?:\\d+\\s*'+FRC+'|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?|'+FRC+')';
var QRE=new RegExp('^\\s*('+NUM+')(?:\\s*(?:-|\u2013|to)\\s*('+NUM+'))?(?=\\s|[A-Za-z(]|$)');
function toNum(s){
  s=s.trim();var m;
  if((m=s.match(new RegExp('^(\\d+)\\s*('+FRC+')$'))))return +m[1]+FR[m[2]];
  if(FR[s]!==undefined)return FR[s];
  if((m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/)))return +m[1]+ +m[2]/ +m[3];
  if((m=s.match(/^(\d+)\/(\d+)$/)))return +m[1]/ +m[2];
  return parseFloat(s.replace(',','.'));
}
function fmt(n){
  if(!isFinite(n)||n<=0)return '';
  if(n>=10)return String(Math.round(n*2)/2).replace(/\.0$/,'');
  var whole=Math.floor(n),fr=n-whole,best='',d=[[0,''],[1/8,'\u215b'],[1/4,'\u00bc'],[1/3,'\u2153'],[3/8,'\u215c'],[1/2,'\u00bd'],[5/8,'\u215d'],[2/3,'\u2154'],[3/4,'\u00be'],[7/8,'\u215e'],[1,'']],bd=9,bv=0;
  for(var i=0;i<d.length;i++){var dd=Math.abs(fr-d[i][0]);if(dd<bd){bd=dd;best=d[i][1];bv=d[i][0]}}
  if(bv===1){whole+=1;best=''}
  if(bd>0.04&&n<10){return String(Math.round(n*10)/10).replace(/\.0$/,'')}
  if(!whole&&!best)return String(Math.round(n*100)/100);
  return (whole?String(whole):'')+(whole&&best?' ':'')+best;
}
function scaleLine(line,f){
  if(f===1)return line;var m=line.match(QRE);if(!m)return line;
  var a=toNum(m[1]),b=m[2]?toNum(m[2]):null;if(!isFinite(a))return line;
  var out=fmt(a*f)+(b!==null&&isFinite(b)?'\u2013'+fmt(b*f):'');
  return out+line.slice(m[0].length);
}
function dur(iso){
  if(!iso||typeof iso!=='string')return '';var m=iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);if(!m)return '';
  var d=+m[1]||0,h=+m[2]||0,mi=+m[3]||0;h+=d*24;var t=[];if(h)t.push(h+' h');if(mi)t.push(mi+' min');return t.join(' ');
}
function txt(v){
  if(v==null)return '';if(typeof v==='string')return v;if(typeof v==='number')return String(v);
  if(Array.isArray(v))return v.map(txt).filter(Boolean).join(', ');if(typeof v==='object')return txt(v.name||v.text||v.url||'');return '';
}
function clean(s){return String(s||'').replace(/<\/?(?:br|p|div|li|ul|ol)\b[^>]*>/gi,' ').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/\s+/g,' ').trim()}
function steps(v,out){
  out=out||[];if(!v)return out;
  if(typeof v==='string'){v.split(/\r?\n+/).forEach(function(l){l=clean(l);if(l)out.push(l)});return out}
  if(Array.isArray(v)){v.forEach(function(x){steps(x,out)});return out}
  if(typeof v==='object'){if(v.itemListElement)return steps(v.itemListElement,out);var t=clean(v.text||v.name);if(t)out.push(t)}
  return out;
}
function img(v){
  if(!v)return '';if(typeof v==='string')return v;if(Array.isArray(v))return img(v[0]);if(typeof v==='object')return img(v.url||v.contentUrl);return '';
}
function isRecipe(o){var t=o&&o['@type'];return t&&(Array.isArray(t)?t:[t]).some(function(x){return /recipe$/i.test(String(x))})}
function findRecipe(node){
  if(!node||typeof node!=='object')return null;
  if(Array.isArray(node)){for(var i=0;i<node.length;i++){var r=findRecipe(node[i]);if(r)return r}return null}
  if(isRecipe(node))return node;
  if(node['@graph'])return findRecipe(node['@graph']);
  return null;
}
function fromJsonLd(obj){
  var r=findRecipe(obj);if(!r)return null;
  var ing=r.recipeIngredient||r.ingredients||[];if(typeof ing==='string')ing=ing.split(/\r?\n|,\s(?=\d)/);
  var o={name:clean(txt(r.name))||'Recipe',image:img(r.image),yield:txt(r.recipeYield),prep:dur(r.prepTime),cook:dur(r.cookTime),total:dur(r.totalTime),
    ingredients:[].concat(ing).map(function(s){return clean(txt(s))}).filter(Boolean),steps:steps(r.recipeInstructions),source:'',notes:''};
  if(!o.ingredients.length&&!o.steps.length)return null;return o;
}
function fromHtml(html){
  var re=/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,m,res=null;
  while((m=re.exec(html))){try{res=fromJsonLd(JSON.parse(m[1].trim()));if(res)return res}catch(e){}}
  return null;
}
function fromText(text){
  var lines=text.replace(/\r/g,'').split('\n').map(function(l){return l.trim()}).filter(Boolean);if(!lines.length)return null;
  var name=lines[0],mode='',ing=[],st=[],yld='';
  for(var i=1;i<lines.length;i++){
    var l=lines[i],low=l.toLowerCase().replace(/[:\s]+$/,'');
    var ys=l.match(/^(?:serves|servings?|yield|makes)[:\s]+(.+)$/i);if(ys&&!yld){yld=ys[1];continue}
    if(/^(ingredients?)$/.test(low)){mode='i';continue}
    if(/^(instructions?|directions?|method|steps?|preparation)$/.test(low)){mode='s';continue}
    if(mode==='i')ing.push(l.replace(/^[-*\u2022]\s*/,''));
    else if(mode==='s')st.push(l.replace(/^(?:step\s*)?\d+[.):]\s*/i,'').replace(/^[-*\u2022]\s*/,''));
  }
  if(!mode){ // no headings: quantity-looking lines are ingredients, long lines are steps
    for(var j=1;j<lines.length;j++){var s=lines[j];if(QRE.test(s)&&s.length<90)ing.push(s);else if(s.length>25)st.push(s.replace(/^\d+[.)]\s*/,''))}
  }
  if(!ing.length&&!st.length)return null;
  return{name:name,image:'',yield:yld,prep:'',cook:'',total:'',ingredients:ing,steps:st,source:'',notes:''};
}
function parse(input){
  input=String(input||'').trim();if(!input)return null;
  if(/^[\[{]/.test(input)){try{var r=fromJsonLd(JSON.parse(input));if(r)return r}catch(e){}}
  if(/<script|<html|<body|<div/i.test(input)){var h=fromHtml(input);if(h)return h}
  return fromText(input);
}
function servings(y){var m=String(y||'').match(/\d+/);return m?+m[0]:0}
function toText(r,factor,base){
  var out=[r.name,''];if(base)out.push('Servings: '+Math.round(base*factor*10)/10);else if(r.yield)out.push('Yield: '+r.yield);
  ['prep','cook','total'].forEach(function(k){if(r[k])out.push(k[0].toUpperCase()+k.slice(1)+': '+r[k])});
  out.push('','Ingredients');r.ingredients.forEach(function(i){out.push('- '+scaleLine(i,factor))});
  out.push('','Steps');r.steps.forEach(function(s,i){out.push((i+1)+'. '+s)});return out.join('\n')+'\n';
}
var api={parse:parse,scaleLine:scaleLine,fmt:fmt,dur:dur,servings:servings,toText:toText,fromHtml:fromHtml,fromJsonLd:fromJsonLd,fromText:fromText};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Recipe=api;
})(typeof window!=='undefined'?window:globalThis);
