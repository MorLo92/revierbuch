/* ---------- Einträge mit der Gruppe teilen (Stufe 2) ----------
   Ein Eintrag gehört dem Los: er wird anhand seiner Position einem Los zugeordnet und, wenn das Los in einer
   deiner Gruppen freigegeben ist und du dort schreiben darfst, in shared_items abgelegt (Soft-Delete).
   Lokal merkt sich der Eintrag: sh (teilen ja/nein), sid (Kennung auf dem Server), shl (Los). */
var SH={items:{},cur:{},q:{},lots:[],el:{},t:0,busy:null,fl:null,err:'',names:{}};
var SH_CAT={markers:'installations',kills:'kills',sightings:'sightings'};
(function(){
  try{var a=JSON.parse(localStorage.getItem('revierbuch.shared')||'null');if(a&&a.items){SH.items=a.items;SH.cur=a.cur||{};SH.t=a.t||0}}catch(e){}
  try{var q=JSON.parse(localStorage.getItem('revierbuch.shq')||'null');if(q&&typeof q==='object')SH.q=q}catch(e){}
  try{var g=JSON.parse(localStorage.getItem('revierbuch.glots')||'null');if(g){SH.lots=g.lots||[];SH.el=g.el||{}}}catch(e){}
})();
function shSave(){try{localStorage.setItem('revierbuch.shared',JSON.stringify({items:SH.items,cur:SH.cur,t:SH.t}))}catch(e){}}
function shSaveQ(){try{localStorage.setItem('revierbuch.shq',JSON.stringify(SH.q))}catch(e){}}
function shClear(){SH.items={};SH.cur={};SH.q={};SH.lots=[];SH.el={};SH.t=0;SH.err='';['revierbuch.shared','revierbuch.shq','revierbuch.glots'].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}})}
function shUuid(){
  try{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}
  var h='0123456789abcdef',s='';for(var i=0;i<36;i++){s+=(i===8||i===13||i===18||i===23)?'-':i===14?'4':h[Math.floor(Math.random()*16)]}return s;
}
function shOn(){return !!accUid()}
function shDefault(){return D.settings.shareOff!==true}
/* Los zu einer Position (nur Lose der Landesdatei) */
function shLotNo(lat,lon){
  if(typeof lat!=='number'||typeof lon!=='number')return null;
  var wx=mx(lon,0),wy=my(lat,0);
  for(var i=0;i<BASE.length;i++){var b=BASE[i];if(wx>=b.bw[0]&&wx<=b.bw[2]&&wy>=b.bw[1]&&wy<=b.bw[3]&&b.W.some(function(p){return inPolyW(wx,wy,p)}))return String(b.no)}
  return null;
}
/* Rechte aus den geladenen Gruppen ableiten und für den Offline-Fall merken */
function shUpdElig(){
  var lots={},el={};
  (ACC.groups||[]).forEach(function(g){(g.lots||[]).forEach(function(l){
    if(!l.approved)return;lots[l.lot_id]=1;var e=el[l.lot_id]=el[l.lot_id]||{};
    ['kills','sightings','installations'].forEach(function(c){if(g.admin||(g.perms||{})[c]==='write')e[c]=true});
  })});
  SH.lots=Object.keys(lots);SH.el=el;
  try{localStorage.setItem('revierbuch.glots',JSON.stringify({lots:SH.lots,el:SH.el}))}catch(e){}
}
var _shAlg=accLoadGroups;
accLoadGroups=function(){return _shAlg.apply(this,arguments).then(function(r){shUpdElig();setTimeout(shSync,50);return r})};
function shElig(lot,cat){return !!(lot&&SH.el[lot]&&SH.el[lot][cat])}
function shEligFor(coll,o){return shOn()&&shElig(shLotNo(o.lat,o.lon),SH_CAT[coll])}
/* ---- Nutzlast ---- */
function shWx(w){if(!w)return undefined;var r={};['t','w','d','g','p','c','at'].forEach(function(k){if(typeof w[k]==='number'&&isFinite(w[k]))r[k]=w[k]});return Object.keys(r).length?r:undefined}
function shData(coll,o){
  var d={};
  if(coll==='kills'){d.species=o.species;d.sex=o.sex;d.age=o.age;d.ts=o.ts;if(typeof o.weight==='number')d.weight=o.weight;if(o.tag)d.tag=String(o.tag).slice(0,40)}
  else if(coll==='sightings'){d.species=o.species;d.sex=o.sex;d.count=o.count||1;d.ts=o.ts}
  else{d.type=o.type;d.name=String(o.name||'').slice(0,80);var w=typeof wxSeatWind==='function'?wxSeatWind(o):undefined;if(w!==undefined)d.wind=w}
  if(o.note)d.note=String(o.note).slice(0,500);
  if(coll!=='markers'&&o.kanzelId){var n=facName(o.kanzelId);if(n)d.kanzel=String(n).slice(0,80)}
  var wx=shWx(o.wx);if(wx&&coll!=='markers')d.wx=wx;
  return d;
}
/* ---- Warteschlange ---- */
function shQueue(op){SH.q[op.id]=op;shSaveQ()}
function shFlush(){
  if(SH.fl){SH.again=true;return SH.fl}
  if(!shOn()||(typeof navigator!=='undefined'&&navigator.onLine===false))return Promise.resolve(false);
  var ids=Object.keys(SH.q);if(!ids.length)return Promise.resolve(true);
  var res=true;
  SH.fl=ids.reduce(function(p,id){return p.then(function(){
    var op=SH.q[id];if(!op||!res)return;
    var rq=op.del?sbApi('/rest/v1/shared_items?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:{deleted:true},headers:{Prefer:'return=minimal'}})
      :sbApi('/rest/v1/shared_items?on_conflict=id',{method:'POST',body:{id:id,lot_id:op.lot,category:op.cat,lat:op.lat,lon:op.lon,data:op.data,deleted:false},headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
    return rq.then(function(){if(SH.q[id]===op)delete SH.q[id];shSaveQ()},function(e){
      var st=e&&e.status;
      if(st&&st>=400&&st<500&&st!==401&&st!==408&&st!==429){if(SH.q[id]===op)delete SH.q[id];shSaveQ();SH.err=accMsg(e)}
      else res=false;
    });
  })},Promise.resolve()).then(function(){SH.fl=null;var again=SH.again&&res;SH.again=false;shUi();return again?shFlush():res},function(){SH.fl=null;SH.again=false;return false});
  return SH.fl;
}
/* ---- Speichern, Löschen ---- */
function shAfterSave(coll,o){
  var cat=SH_CAT[coll];if(!cat||!shOn())return;
  var cur=G(coll).filter(function(x){return x.id===o.id})[0]||o,lot=shLotNo(cur.lat,cur.lon);
  var want=cur.sh===true&&shElig(lot,cat),sid=cur.sid,upd=false;
  if(sid&&cur.shl&&cur.shl!==lot&&(want||cur.sh)){shQueue({id:sid,del:true});sid=null;upd=true}
  if(want){
    if(!sid){sid=shUuid();upd=true}
    shQueue({id:sid,lot:lot,cat:cat,lat:cur.lat,lon:cur.lon,data:shData(coll,cur)});
    if(cur.shl!==lot)upd=true;
  }else if(sid){shQueue({id:sid,del:true})}
  if(upd){var n=clone(cur);if(sid)n.sid=sid;else delete n.sid;if(want)n.shl=lot;else delete n.shl;Store.put(coll,n,true).catch(function(){})}
  shFlush().then(function(){setTimeout(shSync,300)});
}
function shOnDelete(coll,id){
  if(!SH_CAT[coll])return;
  var e=G(coll).filter(function(x){return x.id===id})[0];
  if(e&&e.sid){shQueue({id:e.sid,del:true});shFlush()}
}
/* ---- Abruf ---- */
function shSync(force){
  if(!shOn()||!SH.lots.length)return Promise.resolve(false);
  if(SH.busy)return SH.busy;
  if(!force&&Date.now()-SH.t<20000)return Promise.resolve(true);
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return Promise.resolve(false);
  var lots=SH.lots.slice(),changed=false;
  SH.busy=shFlush().then(function(){
    return lots.reduce(function(p,lot){return p.then(function(){
      var page=function(){
        var c=SH.cur[lot]||{};
        return sbRpc('list_items',{p_lot:lot,p_since:c.t||null,p_since_id:c.id||null,p_limit:500}).then(function(rows){
          if(!Array.isArray(rows))throw new Error('list_items');
          rows.forEach(function(r){changed=true;if(r.deleted)delete SH.items[r.id];else SH.items[r.id]=r});
          if(rows.length){var l=rows[rows.length-1];SH.cur[lot]={t:l.updated_at,id:l.id}}
          if(rows.length>=500)return page();
        });
      };
      return page();
    })},Promise.resolve());
  }).then(function(){
    Object.keys(SH.items).forEach(function(id){if(lots.indexOf(SH.items[id].lot_id)<0){delete SH.items[id];changed=true}});
    Object.keys(SH.cur).forEach(function(l){if(lots.indexOf(l)<0)delete SH.cur[l]});
    SH.t=Date.now();SH.err='';shSave();SH.busy=null;if(changed&&typeof dirty!=='undefined')dirty=true;shUi();return true;
  },function(e){SH.busy=null;SH.err=accMsg(e);shUi();return false});
  return SH.busy;
}
function shUi(){try{if(S.tab==='groups'&&$('#sheet').hidden)renderGroups();if(S.tab==='map')dirty=true}catch(e){}}
/* ---- Karte: Einträge anderer ---- */
function shMine(){var s={};['markers','kills','sightings'].forEach(function(c){(D[c]||[]).forEach(function(o){if(o.sid)s[o.sid]=1})});return s}
function shMapItems(){
  if(!shOn()||!S.layers)return [];
  var mine=shMine(),uid=accUid(),out=[];
  Object.keys(SH.items).forEach(function(id){
    var r=SH.items[id];if(mine[id]||r.owner_id===uid||typeof r.lat!=='number'||typeof r.lon!=='number')return;
    var d=r.data||{},o={id:'sh_'+id,shared:true,approx:!!r.approx,lot:r.lot_id,owner:r.owner_id,lat:r.lat,lon:r.lon};
    if(r.category==='kills'){if(!S.layers.kill)return;Object.assign(o,{species:d.species||'?',sex:d.sex||'u',age:d.age||'u',weight:typeof d.weight==='number'?d.weight:null,ts:d.ts||r.updated_at,tag:d.tag,note:d.note,kanzel:d.kanzel,wx:d.wx,kanzelId:''});out.push({k:'kill',o:o})}
    else if(r.category==='sightings'){if(!S.layers.sight)return;Object.assign(o,{species:d.species||'?',sex:d.sex||'u',count:d.count||1,ts:d.ts||r.updated_at,note:d.note,kanzel:d.kanzel,wx:d.wx,kanzelId:''});out.push({k:'sight',o:o})}
    else if(r.category==='installations'){if(!S.layers.fac)return;Object.assign(o,{type:FAC[d.type]?d.type:'sonst',name:d.name||'',note:d.note,wind:d.wind});out.push({k:'fac',o:o})}
  });
  return out;
}
function shRing(x,y,o){ctx.save();ctx.setLineDash([3,3]);ctx.lineWidth=1.8;ctx.strokeStyle=pal.ink;ctx.beginPath();ctx.arc(x,y,o.approx?21:18,0,7);ctx.stroke();ctx.restore()}
/* ---- Detailansicht ---- */
function shDetailRows(kind,o){
  if(o.shared){
    var r='<dt>Los</dt><dd><span data-noi18n>'+esc(o.lot)+'</span></dd>';
    if(o.kanzel)r+='<dt>Von</dt><dd>'+esc(o.kanzel)+'</dd>';
    if(o.approx)r+='<dt>Position</dt><dd class="hint">ungefähr (Gastansicht)</dd>';
    else if(o.owner){r+='<dt>Eingetragen von</dt><dd id="shOwner" data-noi18n>…</dd>';shOwnerName(o.owner)}
    return r;
  }
  if(o.sh&&o.sid)return '<dt>Geteilt</dt><dd><span>In Gruppe geteilt, Los</span> <span data-noi18n>'+esc(o.shl||'')+'</span></dd>';
  return '';
}
function shOwnerName(id){
  var set=function(n){var e=$('#shOwner');if(e)e.textContent=n||'?'};
  if(SH.names[id]!==undefined){setTimeout(function(){set(SH.names[id])},0);return}
  sbq('profiles?select=id,display_name&id=eq.'+encodeURIComponent(id)).then(function(r){SH.names[id]=(r[0]&&r[0].display_name)||'';set(SH.names[id])},function(){set('')});
}
/* ---- Formular: Teilen-Kästchen ---- */
function shFormHtml(kind,d){
  var coll={marker:'markers',sight:'sightings',kill:'kills'}[kind];
  if(!shOn()||!coll||d.lat==null)return '';
  var lot=shLotNo(d.lat,d.lon);if(!shElig(lot,SH_CAT[coll]))return '';
  if(d.sh===undefined)d.sh=shDefault();
  return '<div class="field" id="shBox"><label class="pick"><input type="checkbox" id="shChk"'+(d.sh?' checked':'')+'><span>In Gruppe teilen</span> <small data-noi18n>(Los '+esc(lot)+')</small></label>'+
    '<span class="hint">Mitglieder sehen den Eintrag je nach ihrer Rolle. Gäste sehen nur die ungefähre Position und wenige Angaben.</span></div>';
}
document.addEventListener('change',function(e){if(e.target&&e.target.id==='shChk'&&S.form)S.form.d.sh=!!e.target.checked});
/* ---- Karte Gruppen-Tab ---- */
function shCardHtml(){
  if(!shOn())return '';
  var n=Object.keys(SH.items).length,q=Object.keys(SH.q).length;
  var h='<div class="card"><h2 class="sec">Geteilte Einträge</h2>';
  if(!SH.lots.length)return h+'<p class="hint">Sobald ein Los deiner Gruppe freigegeben ist, kannst du hier Einträge teilen.</p></div>';
  h+='<p class="hint"><span data-noi18n>'+n+'</span> <span>Einträge anderer Mitglieder</span>'+(SH.t?' · <span>Stand</span> <span data-noi18n>'+wxHm(SH.t)+'</span>':'')+(q?' · <span data-noi18n>'+q+'</span> <span>Änderungen warten auf Verbindung</span>':'')+'</p>';
  if(SH.err)h+='<p class="warnbox">'+esc(SH.err)+'</p>';
  h+='<div class="btnrow"><button class="btn" type="button" data-sh="sync">Jetzt abgleichen</button><button class="btn" type="button" data-sh="all">Bestehende Einträge teilen</button></div>'+
   '<div class="btnrow" style="margin-top:6px"><button class="btn" type="button" data-sh="def">'+(shDefault()?'Neue Einträge automatisch teilen: an':'Neue Einträge automatisch teilen: aus')+'</button></div>'+
   '<p class="hint">Einträge gehören dem Los: sie bleiben, wenn du die Gruppe verlässt.</p></div>';
  return h;
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-sh]');if(!b)return;var k=b.dataset.sh;
  if(k==='sync'){b.disabled=true;shSync(true).then(function(ok){if(!ok)toast('Abgleich nicht möglich.');renderGroups()})}
  else if(k==='def'){guard(Store.setting({shareOff:shDefault()?true:false})).then(function(){renderGroups()})}
  else if(k==='all'){
    if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='Wirklich alle teilen?';return}
    var n=0;
    ['markers','kills','sightings'].forEach(function(c){D[c].slice().forEach(function(o){
      if(o.sh===true&&o.sid)return;if(!shEligFor(c,o))return;var x=clone(o);x.sh=true;n++;
      Store.put(c,x,true).then(function(){shAfterSave(c,x)}).catch(function(){})})});
    toast(n?n+(n===1?' Eintrag wird geteilt':' Einträge werden geteilt'):'Nichts zu teilen.');
    setTimeout(function(){renderGroups()},400);
  }
});
window.addEventListener('online',function(){setTimeout(function(){shFlush().then(function(){shSync(true)})},1500)});
setInterval(function(){if(!document.hidden&&shOn())shSync()},120000);
setTimeout(function(){if(shOn()&&!ACC.groups){accLoadAll(true).catch(function(){})}else if(shOn())shSync()},2500);
