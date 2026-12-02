/* ---------- Härtung: Import/Altdaten bereinigen, Zurück-Taste, Schutz vor Fehlbedienung ---------- */
function hsLocalDate(ts){var d=new Date(ts);if(isNaN(d))return '';var p=function(n){return (n<10?'0':'')+n};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function hsClean(o){
  if(!o||typeof o!=='object')return null;
  var I=function(v,mx){v=+v;return Number.isInteger(v)&&v>0&&v<=mx?v:null};
  if('count' in o){o.count=I(o.count,9999)||1}
  ['cm','cf','cu'].forEach(function(k){if(k in o){var v=+o[k];o[k]=Number.isInteger(v)&&v>=0&&v<=9999?v:0}});
  if('weight' in o&&o.weight!=null){var w=+String(o.weight).replace(',','.');o.weight=isFinite(w)&&w>0&&w<=1000?w:null}
  if(('sex' in o||'species' in o)&&['m','w','u','g'].indexOf(o.sex)<0)o.sex='u';
  if('upd' in o&&(typeof o.upd!=='string'||isNaN(new Date(o.upd))))delete o.upd;
  if('lat' in o&&o.lat!=null&&!(Math.abs(o.lat)<=90))o.lat=NaN;if('lon' in o&&o.lon!=null&&!(Math.abs(o.lon)<=180))o.lon=NaN;
  ['name','note','tag','species','age'].forEach(function(k){if(k in o&&o[k]!=null){o[k]=String(o[k]).slice(0,2000)}});
  return o}
function hsParse(){
  var raw=null,j=null;
  try{raw=localStorage.getItem(LS);Store.lastRaw=raw;j=JSON.parse(raw||'null')}catch(e){
    try{if(raw){localStorage.setItem(LS+'.corrupt',raw)}}catch(x){}
    S.corrupt=true;setTimeout(function(){try{toast('Die gespeicherten Daten waren beschädigt. Eine Kopie liegt zur Rettung im Gerät.')}catch(e){}},1500);return null}
  if(!j||typeof j!=='object')return null;
  ['markers','sightings','kills','lots'].forEach(function(n){j[n]=Array.isArray(j[n])?j[n].filter(function(o){return o&&typeof o==='object'&&typeof o.id==='string'}):[];if(n!=='lots')j[n].forEach(hsClean)});
  j.settings=hsSettings(j.settings);
  if(j.settings.myLots!=null&&!Array.isArray(j.settings.myLots))j.settings.myLots=[];
  return j}
/* Zurück-Taste schliesst das offene Blatt */
var hsPush=false,hsPop=false,hsWait=false;
function hsOpen(){S.ovArm=0;if(!$('#sheet').hidden||hsPush||hsWait)return;try{history.pushState({rbSheet:1},'');hsPush=true}catch(e){}}
function hsClose(){S.ovArm=0;if(hsPush&&!hsPop){hsPush=false;hsWait=true;setTimeout(function(){hsWait=false},600);try{history.back()}catch(e){hsWait=false}}else hsPush=false}
window.addEventListener('popstate',function(){if(hsWait){hsWait=false;return}if(!$('#sheet').hidden&&hsPush){if(!hsOvOk()){try{history.pushState({rbSheet:1},'')}catch(e){}return}hsPop=true;hsPush=false;try{closeSheet()}finally{hsPop=false}}});
/* zweiter Tipp zum Löschen nicht sofort (Doppeltipp) */
$('#sheetBody').addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.s==='1'){if(Date.now()-(b._t||0)<700){e.stopImmediatePropagation();e.preventDefault()}}else b._t=Date.now()},true);
/* Tippen neben das Blatt: bei offenem Formular erst bestätigen */
function hsOvOk(){if(!S.form||!S.form.d)return true;if(Date.now()<(S.ovArm||0)){return true}S.ovArm=Date.now()+4000;toast('Nochmal tippen zum Verwerfen');return false}
/* parallele Tabs: lokale Daten nachladen */
window.addEventListener('storage',function(e){if(e.key!==LS||S.mode!=='local'||!$('#sheet').hidden)return;try{Store.loadLocal();renderAll()}catch(x){}});
/* Ruhe: Zeichenschleife drosseln */
var lastAct=performance.now();['pointerdown','pointermove','keydown','wheel','touchstart'].forEach(function(t){window.addEventListener(t,function(){lastAct=performance.now()},{passive:true,capture:true})});
function impKeep(a,b){return !!a.upd&&(!b.upd||b.upd<=a.upd)}
var HS_ARR=['dashWidgets','statOrder','hunts','parcels','damages','tracks','reservations','myLots','lotPlans'];
function hsSettings(st){if(!st||typeof st!=='object'||Array.isArray(st))return {};HS_ARR.forEach(function(k){if(st[k]!=null&&!Array.isArray(st[k]))delete st[k];else if(Array.isArray(st[k])&&k!=='myLots'&&k!=='statOrder')st[k]=st[k].filter(function(x){return x&&typeof x==='object'})});
  if(st.plans!=null&&(typeof st.plans!=='object'||Array.isArray(st.plans)))delete st.plans;
  else if(st.plans)Object.keys(st.plans).forEach(function(y){if(!Array.isArray(st.plans[y]))delete st.plans[y];else st.plans[y]=st.plans[y].filter(function(x){return x&&typeof x==='object'})});return st}
if(navigator.serviceWorker&&navigator.serviceWorker.controller){navigator.serviceWorker.addEventListener('controllerchange',function(){try{toast('Eine neue Version wurde geladen. Beim nächsten Öffnen ist sie aktiv.')}catch(e){}})}
function hsMerge(){var raw=null,j;try{raw=localStorage.getItem(LS)}catch(e){return}if(!raw||raw===Store.lastRaw)return;try{j=JSON.parse(raw)}catch(e){return}
  ['markers','sightings','kills','lots'].forEach(function(c){var ids={};D[c].forEach(function(o){ids[o.id]=1});(Array.isArray(j[c])?j[c]:[]).forEach(function(o){if(o&&typeof o.id==='string'&&!ids[o.id]){hsClean(o);if(c==='lots'&&typeof prepCustom==='function')prepCustom(o);D[c].push(o)}})})}
var HS_LST=['hunts','parcels','damages','reservations','tracks'];
function hsMergeSettings(loc,imp){if(!imp)return imp;HS_LST.forEach(function(k){if(Array.isArray(imp[k])){var base=Array.isArray(loc&&loc[k])?loc[k]:[],ids={};base.forEach(function(x){if(x&&x.id)ids[x.id]=1});imp[k]=base.concat(imp[k].filter(function(x){return x&&x.id&&!ids[x.id]}))}});
  if(imp.plans&&typeof imp.plans==='object'){imp.plans=Object.assign({},imp.plans,(loc&&loc.plans)||{})}return imp}
function trT(x){var r=typeof trStr==='function'?trStr(x):null;return r==null?x:r}
/* ---------- Marker bündeln (Cluster), wenn sehr viele auf dem Schirm sind ---------- */
function itemsC(){
  var its=items();if(its.length<80||S.view.z>=17)return its;
  var cell=Math.max(48,56*MKS),on=[],i,s,o;
  for(i=0;i<its.length;i++){o=its[i].o;s=toScr(o.lat,o.lon);if(s.x<-60||s.x>W+60||s.y<-60||s.y>H+60)continue;its[i]._s=s;on.push(its[i])}
  if(on.length<60)return its;
  var g={},out=[];
  on.forEach(function(it){if(S.sel&&S.sel.id===it.o.id){out.push(it);return}var k=Math.floor(it._s.x/cell)+':'+Math.floor(it._s.y/cell);(g[k]=g[k]||[]).push(it)});
  Object.keys(g).forEach(function(k){var a=g[k];if(a.length<2){out.push(a[0]);return}
    var la=0,lo=0,n=0;a.forEach(function(it){la+=it.o.lat;lo+=it.o.lon;n+=(it.k==='sight'?(it.o.count||1):1)});
    out.push({k:'clu',o:{id:'clu'+k,lat:la/a.length,lon:lo/a.length,n:a.length,tot:n}})});
  return out}
function cluMark(x,y,n){var r=Math.min(26,13+Math.sqrt(n)*3.2);
  ctx.beginPath();ctx.arc(x,y,r+3,0,7);ctx.fillStyle=pal.surface;ctx.fill();
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=pal.ink;ctx.fill();
  ctx.fillStyle=pal.surface;ctx.font='700 14px "Barlow Condensed",Arial Narrow,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),x,y+.5)}
/* ---------- Rückholen: Rettungskopie und Import rückgängig ---------- */
function hsSnap(){try{var raw=localStorage.getItem(LS);if(raw){localStorage.setItem(LS+'.prev',raw);localStorage.setItem(LS+'.prevAt',new Date().toISOString())}}catch(e){try{localStorage.removeItem(LS+'.prev')}catch(x){}}}
function hsHas(k){try{return !!localStorage.getItem(LS+k)}catch(e){return false}}
function hsRescueHtml(){
  if(S.mode==='cloud')return '';
  var pv=hsHas('.prev'),co=hsHas('.corrupt');if(!pv&&!co)return '';
  var at='';try{var a=localStorage.getItem(LS+'.prevAt');if(a)at=fmtDate(a)}catch(e){}
  return '<div class="card"><h2 class="sec">Rückholen</h2>'+
   (pv?'<p class="hint"><span>Vor dem letzten Einlesen einer Sicherung hat die App deinen Stand gesichert.</span> <span data-noi18n>'+esc(at)+'</span></p><div class="btnrow"><button class="btn" id="hsUndo" type="button">Letztes Einlesen rückgängig machen</button></div>':'')+
   (co?'<p class="hint">Beim Start waren die gespeicherten Daten beschädigt. Die App hat eine Kopie aufgehoben. Du kannst sie herunterladen und aufbewahren.</p><div class="btnrow"><button class="btn" id="hsRescue" type="button">Rettungskopie herunterladen</button><button class="btn sm danger" id="hsRescueDel" type="button">Rettungskopie löschen</button></div>':'')+'</div>'}
function hsRescueBind(){
  var u=$('#hsUndo');if(u)u.onclick=function(){
    if(u.dataset.s!=='1'){u.dataset.s='1';u.textContent=trT('Wirklich zurücksetzen? Eingelesenes geht verloren.');return}
    var j=null;try{j=JSON.parse(localStorage.getItem(LS+'.prev'))}catch(e){}
    if(!j||typeof j!=='object'){toast('Die Sicherung ist nicht lesbar.');return}
    ['markers','sightings','kills','lots'].forEach(function(n){D[n]=Array.isArray(j[n])?j[n].filter(function(o){return o&&typeof o.id==='string'}):[];if(n!=='lots')D[n].forEach(hsClean)});
    D.lots.forEach(function(l){try{prepCustom(l)}catch(e){}});D.settings=hsSettings(j.settings);
    S.lsFail=false;Store.saveLocal();try{localStorage.removeItem(LS+'.prev');localStorage.removeItem(LS+'.prevAt')}catch(e){}
    renderAll();toast(S.lsFail?'Der Speicher ist voll: Die Daten konnten nicht gespeichert werden.':'Das Einlesen wurde rückgängig gemacht.')};
  var r=$('#hsRescue');if(r)r.onclick=function(){var raw='';try{raw=localStorage.getItem(LS+'.corrupt')||''}catch(e){}
    saveFile({filename:'revierbuch-rettung-'+today()+'.txt',data:raw}).then(function(){toast('Rettungskopie gespeichert')}).catch(function(e){if(!e||e.code!=='declined')toast('Speichern nicht möglich.')})};
  var d=$('#hsRescueDel');if(d)d.onclick=function(){if(d.dataset.s!=='1'){d.dataset.s='1';d.textContent=trT('Wirklich löschen?');return}try{localStorage.removeItem(LS+'.corrupt')}catch(e){}renderData()}}
