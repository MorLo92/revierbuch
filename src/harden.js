/* ---------- Härtung: Import/Altdaten bereinigen, Zurück-Taste, Schutz vor Fehlbedienung ---------- */
function hsLocalDate(ts){var d=new Date(ts);if(isNaN(d))return '';var p=function(n){return (n<10?'0':'')+n};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function hsClean(o){
  if(!o||typeof o!=='object')return null;
  var I=function(v,mx){v=+v;return Number.isInteger(v)&&v>0&&v<=mx?v:null};
  if('count' in o){o.count=I(o.count,9999)||1}
  ['cm','cf','cu'].forEach(function(k){if(k in o){var v=+o[k];o[k]=Number.isInteger(v)&&v>=0&&v<=9999?v:0}});
  if('weight' in o&&o.weight!=null){var w=+o.weight;o.weight=isFinite(w)&&w>0&&w<=1000?w:null}
  if('sex' in o&&['m','w','u'].indexOf(o.sex)<0)o.sex='u';
  ['name','note','tag','species','age'].forEach(function(k){if(k in o&&o[k]!=null){o[k]=String(o[k]).slice(0,2000)}});
  return o}
function hsParse(){
  var raw=null,j=null;
  try{raw=localStorage.getItem(LS);j=JSON.parse(raw||'null')}catch(e){
    try{if(raw){localStorage.setItem(LS+'.corrupt',raw)}}catch(x){}
    S.corrupt=true;setTimeout(function(){try{toast('Die gespeicherten Daten waren beschädigt. Eine Kopie liegt zur Rettung im Gerät.')}catch(e){}},1500);return null}
  if(!j||typeof j!=='object')return null;
  ['markers','sightings','kills','lots'].forEach(function(n){j[n]=Array.isArray(j[n])?j[n].filter(function(o){return o&&typeof o==='object'&&typeof o.id==='string'}):[];if(n!=='lots')j[n].forEach(hsClean)});
  if(!j.settings||typeof j.settings!=='object'||Array.isArray(j.settings))j.settings={};
  if(j.settings.myLots!=null&&!Array.isArray(j.settings.myLots))j.settings.myLots=[];
  return j}
/* Zurück-Taste schliesst das offene Blatt */
var hsPush=false,hsPop=false;
function hsOpen(){if(!$('#sheet').hidden||hsPush)return;try{history.pushState({rbSheet:1},'');hsPush=true}catch(e){}}
function hsClose(){if(hsPush&&!hsPop){hsPush=false;try{history.back()}catch(e){}}else hsPush=false}
window.addEventListener('popstate',function(){if(!$('#sheet').hidden&&hsPush){hsPop=true;hsPush=false;try{closeSheet()}finally{hsPop=false}}});
/* zweiter Tipp zum Löschen nicht sofort (Doppeltipp) */
$('#sheetBody').addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.s==='1'){if(Date.now()-(b._t||0)<700){e.stopImmediatePropagation();e.preventDefault()}}else b._t=Date.now()},true);
/* Tippen neben das Blatt: bei offenem Formular erst bestätigen */
function hsOvOk(){if(!S.form||!S.form.d)return true;if(Date.now()<(S.ovArm||0)){return true}S.ovArm=Date.now()+4000;toast('Nochmal daneben tippen zum Verwerfen');return false}
/* parallele Tabs: lokale Daten nachladen */
window.addEventListener('storage',function(e){if(e.key!==LS||S.mode!=='local'||!$('#sheet').hidden)return;try{Store.loadLocal();renderAll()}catch(x){}});
/* Ruhe: Zeichenschleife drosseln */
var lastAct=performance.now();['pointerdown','pointermove','keydown','wheel','touchstart'].forEach(function(t){window.addEventListener(t,function(){lastAct=performance.now()},{passive:true,capture:true})});
function impKeep(a,b){return !!a.upd&&(!b.upd||b.upd<=a.upd)}
