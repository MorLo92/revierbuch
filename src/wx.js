/* ---------- Wetter und Wind (Open-Meteo, ohne Schlüssel) ---------- */
var WX_KEY='revierbuch.wx',WX={d:null,busy:null};
var WX_CARD='https://api.open-meteo.com/v1/forecast';
var WX_ARCH='https://archive-api.open-meteo.com/v1/archive';
var WX_HOURLY='temperature_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
function wxOn(){return D.settings.wxOff!==true}
function wxLoad(){try{var c=JSON.parse(localStorage.getItem(WX_KEY)||'null');if(c&&c.cur&&c.t&&c.hr)WX.d=c}catch(e){}}
function wxSave(){try{localStorage.setItem(WX_KEY,JSON.stringify(WX.d))}catch(e){}}
wxLoad();
/* Richtungen: Grad (woher der Wind kommt) in Himmelsrichtung, je Sprache */
var WX_DIRS={de:['N','NO','O','SO','S','SW','W','NW'],fr:['N','NE','E','SE','S','SO','O','NO'],lb:['N','NO','O','SO','S','SW','W','NW'],en:['N','NE','E','SE','S','SW','W','NW']};
function wxDirName(deg){var a=WX_DIRS[LANG]||WX_DIRS.de;return a[Math.round((((deg%360)+360)%360)/45)%8]}
function wxFmt(x){return (Math.round(x*10)/10).toLocaleString(LOC)}
function wxBft(kmh){kmh=Math.round(kmh);var l=[1,6,12,20,29,39,50,62,75,89,103,118];for(var i=0;i<l.length;i++)if(kmh<l[i])return i;return 12}
function wxRound(x){return Math.round(x*20)/20}
function wxPosNow(){var p=typeof defaultPos==='function'?defaultPos():{lat:49.8,lon:6.1};return {lat:wxRound(p.lat),lon:wxRound(p.lon)}}
function wxCodeText(c){
  if(c==null)return '';
  if(c===0)return 'klar';if(c===1)return 'überwiegend klar';if(c===2)return 'teils bewölkt';if(c===3)return 'bedeckt';
  if(c===45||c===48)return 'Nebel';if(c>=51&&c<=57)return 'Nieselregen';if(c>=61&&c<=67)return 'Regen';
  if(c>=71&&c<=77)return 'Schnee';if(c>=80&&c<=82)return 'Regenschauer';if(c===85||c===86)return 'Schneeschauer';if(c>=95)return 'Gewitter';
  return 'wechselhaft';
}
function wxFetchJson(url,ms){
  var ac=typeof AbortController!=='undefined'?new AbortController():null,t=ac?setTimeout(function(){ac.abort()},ms||8000):0;
  return fetch(url,{signal:ac?ac.signal:undefined}).then(function(r){clearTimeout(t);if(!r.ok)throw new Error('wx '+r.status);return r.json()},function(e){clearTimeout(t);throw e});
}
/* Aktuelles Wetter und die nächsten Stunden */
function wxNum(x){return typeof x==='number'&&isFinite(x)}
function wxRefresh(force){
  if(!wxOn())return Promise.resolve(null);
  if(WX.busy)return WX.busy;
  var p=wxPosNow();
  if(!force&&WX.d&&Date.now()-WX.d.t<30*60000&&Math.abs(WX.d.lat-p.lat)<0.1&&Math.abs(WX.d.lon-p.lon)<0.1)return Promise.resolve(WX.d);
  if(!force&&WX.err&&Date.now()-WX.err<5*60000)return Promise.resolve(WX.d);
  if(typeof navigator!=='undefined'&&navigator.onLine===false){WX.err=Date.now();return Promise.resolve(WX.d)}
  var url=WX_CARD+'?latitude='+p.lat+'&longitude='+p.lon+'&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly='+WX_HOURLY+'&forecast_days=4&wind_speed_unit=kmh&timezone=UTC';
  WX.busy=wxFetchJson(url,9000).then(function(j){
    var c=j&&j.current,h=j&&j.hourly;
    if(!c||!wxNum(c.wind_speed_10m)||!wxNum(c.wind_direction_10m)||!wxNum(c.temperature_2m)||!h||!Array.isArray(h.time))throw new Error('wx data');
    var hr=[],now=Date.now(),n=function(a,i){return a&&wxNum(a[i])?a[i]:null};
    h.time.forEach(function(s,i){var ts=new Date(s+'Z').getTime();if(isNaN(ts)||ts<now-3600000||hr.length>=100)return;var w=n(h.wind_speed_10m,i),d=n(h.wind_direction_10m,i);if(w==null||d==null)return;hr.push({ts:ts,t:n(h.temperature_2m,i),w:w,d:d,g:n(h.wind_gusts_10m,i),p:n(h.precipitation,i),c:n(h.weather_code,i)})});
    WX.d={t:Date.now(),lat:p.lat,lon:p.lon,cur:{t:c.temperature_2m,a:wxNum(c.apparent_temperature)?c.apparent_temperature:null,p:wxNum(c.precipitation)?c.precipitation:null,c:wxNum(c.weather_code)?c.weather_code:null,w:c.wind_speed_10m,d:c.wind_direction_10m,g:wxNum(c.wind_gusts_10m)?c.wind_gusts_10m:null},hr:hr};
    WX.err=0;wxSave();
  }).then(function(){WX.busy=null;wxAfter();return WX.d},function(){WX.busy=null;WX.err=Date.now();wxAfter();return WX.d});
  return WX.busy;
}
function wxAfter(){
  try{wxMapUpdate();if(S.tab==='start'&&$('#startBody')&&$('#sheet').hidden&&typeof renderStart==='function'&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))renderStart()}catch(e){}
}
/* Pfeil: zeigt, wohin der Wind weht */
function wxArrow(deg,size){
  var s=size||22;
  return '<svg class="wxar" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate('+Math.round((deg||0)%360)+'deg);flex:none"><path d="M12 3v17M6 14l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function wxHm(ts){var d=new Date(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function wxAge(){if(!WX.d)return '';var m=Math.round((Date.now()-WX.d.t)/60000);return m<2?'gerade eben':m<60?('vor '+m+' Min.'):(m<720?'Stand '+wxHm(WX.d.t):'Stand '+new Date(WX.d.t).toLocaleDateString('de-LU',{day:'2-digit',month:'2-digit'})+' '+wxHm(WX.d.t))}
function wxAgeHtml(){var a=wxAge();return /\d/.test(a)?'<span>'+a+'</span>':'<span>'+a+'</span>'}
function wxWindLine(w,d,g){
  if(w==null||d==null)return '';
  return '<span data-noi18n>'+wxDirName(d)+' · '+Math.round(w)+' km/h'+'</span>'+(g!=null&&g-w>=8?'<span data-noi18n> · </span><span>Böen</span> <span data-noi18n>'+Math.round(g)+' km/h</span>':'');
}
/* Bewertung für einen Sitz mit Blickrichtung: Wind von vorn ist günstig */
function wxSeatAdvice(dirSeat,windFrom){
  if(typeof dirSeat!=='number'||windFrom==null)return null;
  var dl=Math.abs(((windFrom-dirSeat)+540)%360-180);
  if(dl<=50)return {k:'ok',t:'Wind kommt von vorn: günstig'};
  if(dl<=115)return {k:'mid',t:'Wind kommt von der Seite: bedingt günstig'};
  return {k:'bad',t:'Wind kommt von hinten: das Wild kann dich wittern'};
}
function wxCardHtml(){
  if(!wxOn())return '';
  wxRefresh(false);
  var d=WX.d;
  var head='<div style="display:flex;align-items:center;gap:8px"><h2 class="sec" style="margin:0;flex:1">Wetter und Wind</h2><button class="btn sm" type="button" data-wxr style="min-height:44px">Aktualisieren</button></div>';
  if(!d)return '<div class="card">'+head+'<p class="hint" style="margin-top:8px">'+(WX.busy?'Wetter wird geladen …':WX.err?'Wetter konnte nicht geladen werden. Es wird später erneut versucht.':'Noch keine Wetterdaten. Sie werden geladen, sobald du online bist.')+'</p></div>';
  var c=d.cur,stale=Date.now()-d.t>90*60000;
  var h='<div style="display:flex;align-items:center;gap:14px;margin-top:8px"><div class="big" style="min-width:0" data-noi18n>'+Math.round(c.t)+'°</div><div style="min-width:0"><div>'+esc(wxCodeText(c.c))+'</div>'+(c.a!=null?'<div class="hint"><span data-noi18n>'+Math.round(c.a)+'° </span><span>gefühlt</span></div>':'')+'</div></div>';
  h+='<div style="display:flex;align-items:center;gap:10px;margin-top:10px;color:var(--ink)">'+wxArrow(c.d,30)+'<div><div><b>Wind aus</b> '+wxWindLine(c.w,c.d,c.g)+'</div><div class="hint"><span>Windstärke</span> <span data-noi18n>'+wxBft(c.w)+'</span> Bft'+(c.p>0?' · <span>Niederschlag</span> <span data-noi18n>'+wxFmt(c.p)+'</span> mm':'')+'</div></div></div>';
  var hrs=d.hr.filter(function(x){return x.ts>=Date.now()-1800000}).filter(function(x,i){return i%3===0}).slice(0,8);
  if(hrs.length)h+='<div style="display:flex;gap:6px;overflow-x:auto;margin-top:12px;padding-bottom:2px">'+hrs.map(function(x){return '<div style="flex:none;min-width:52px;text-align:center;padding:6px 4px;border:1px solid var(--line);border-radius:6px"><div class="hint" data-noi18n>'+wxHm(x.ts)+'</div><div data-noi18n><b>'+(x.t==null?'–':Math.round(x.t)+'°')+'</b></div><div style="display:flex;justify-content:center;margin:2px 0">'+wxArrow(x.d,18)+'</div><div class="hint" data-noi18n>'+Math.round(x.w)+'</div>'+(x.p>0.1?'<div class="hint" data-noi18n>'+wxFmt(x.p)+' mm</div>':'')+'</div>'}).join('')+'</div>';
  h+='<p class="hint" style="margin-top:8px">'+(stale?'<span>Zuletzt geladen:</span> ':'')+wxAgeHtml()+' <span data-noi18n>·</span> <span>Quelle: Open-Meteo. Der Pfeil zeigt, wohin der Wind weht. Km/h bei den Stunden.</span></p>';
  return '<div class="card">'+head+h+'</div>';
}
function wxBindStart(){
  $$('#startBody [data-wxr]').forEach(function(b){b.onclick=function(){b.disabled=true;toast('Wetter wird geladen …');wxRefresh(true).then(function(d){if(WX.err)toast(d?'Keine Verbindung. Gezeigt werden die zuletzt geladenen Werte.':'Keine Verbindung.');renderStart()})}});
}
/* Windanzeige auf der Karte */
function wxMapUpdate(){
  var b=$('#windBox');if(!b)return;
  if(!wxOn()||!WX.d||!wxNum(WX.d.cur.w)){b.hidden=true;return}
  var c=WX.d.cur;
  b.hidden=false;b.innerHTML=wxArrow(c.d,22)+'<span data-noi18n>'+wxDirName(c.d)+' '+Math.round(c.w)+'</span>';
  var tx=((typeof trStr==='function'&&trStr('Wind aus'))||'Wind aus')+' '+wxDirName(c.d)+', '+Math.round(c.w)+' km/h';
  b.title=tx;b.setAttribute('aria-label',tx);
}
wxMapUpdate();
document.addEventListener('click',function(e){
  var w=e.target.closest&&e.target.closest('#windBox');if(!w)return;
  openSheet('<div id="wxSheet"></div><div class="btnrow"><button class="btn primary" type="button" id="wxClose">Schließen</button></div>');
  var box=$('#wxSheet');box.innerHTML=wxCardHtml();$('#wxClose').onclick=closeSheet;
  $$('#wxSheet [data-wxr]').forEach(function(b){b.onclick=function(){wxRefresh(true).then(function(){box.innerHTML=wxCardHtml();$$('#wxSheet [data-wxr]').forEach(function(x){x.onclick=b.onclick})})}});
});
/* Stand: gewünschte Windrichtung (Richtung, aus der der Wind kommen soll) */
function wxSeatWind(o){var a=wxDirVal(o.wind);return a!==undefined?a:wxDirVal(o.dir)}
function wxDirVal(v){return typeof v==='number'&&isFinite(v)&&v>=0&&v<360?Math.round(v)%360:undefined}
function wxSeatField(d){
  var w=wxSeatWind(d),has=typeof w==='number';
  return '<div class="field" id="wxSeatBox"'+(SEATS.indexOf(d.type)>-1?'':' hidden')+'><span class="lbl">Gewünschte Windrichtung</span>'+
   '<div style="display:flex;align-items:center;gap:10px">'+(has?wxArrow(w,26)+'<span data-noi18n>'+wxDirName(w)+' · '+Math.round(w)+'°</span>':'<span class="hint">keine Angabe</span>')+'</div>'+
   '<div class="btnrow" style="margin-top:6px"><button class="btn sm" type="button" id="wxPick" style="min-height:44px">Windrichtung auf Karte</button>'+(has?'<button class="btn sm" type="button" id="wxClr" style="min-height:44px">Entfernen</button>':'')+'</div>'+
   '<span class="hint">Der Wind soll von dort kommen, damit er dir ins Gesicht weht.</span></div>';
}
/* Abweichung in Grad (0 bis 180) */
function wxDev(a,b){return Math.abs(((a-b)+540)%360-180)}
function wxSeatAdvice(w,windFrom,spd){
  if(typeof w!=='number'||windFrom==null)return null;
  var dl=wxDev(w,windFrom);
  if(dl<=45)return {k:'ok',t:'Wind kommt aus der gewünschten Richtung: günstig'};
  if(dl<=90)return {k:'mid',t:'Wind weicht etwas ab: noch brauchbar'};
  return {k:'bad',t:'Wind weicht um mehr als 90° ab: das Wild kann dich wittern'};
}
function wxPlaceHint(on){var a=$('#placeHint'),b=$('#placeHintW');if(a)a.hidden=!!on;if(b)b.hidden=!on}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('#wxPick,#wxClr');if(!t||!S.form)return;
  var f=S.form,d=f.d;
  if(t.id==='wxClr'){delete d.wind;delete d.dir;openForm(f.kind,d,f.edit);return}
  if(d.lat==null){toast('Bitte zuerst eine Position festlegen.');return}
  S.form.keep=true;closeSheet();switchTab('map');
  /* Fadenkreuz startet 120 m in der bisherigen Windrichtung (oder westlich) */
  var w0=wxSeatWind(d);if(typeof w0!=='number')w0=270;
  var br=w0*Math.PI/180,dist=120,dlat=Math.cos(br)*dist/111320,dlon=Math.sin(br)*dist/(111320*Math.cos(d.lat*Math.PI/180));
  centerOn(d.lat+dlat,d.lon+dlon,16.5);
  $('#placeTitle').textContent='Gewünschte Windrichtung';wxPlaceHint(true);
  S.placing={wind:{lat:d.lat,lon:d.lon},ok:function(){
    var s=toScr(d.lat,d.lon),cx=W/2,cy=H/2,dx=cx-s.x,dy=s.y-cy;
    if(Math.hypot(dx,dy)<12){toast('Das Fadenkreuz liegt zu nah am Stand.');return}
    d.wind=Math.round(((Math.atan2(dx,dy)*180/Math.PI)+360)%360);delete d.dir;endPlace();openForm(f.kind,d,f.edit)},
   no:function(){endPlace();openForm(f.kind,d,f.edit)}};
  renderAll();
});
/* Pfeile auf der Karte: tail dort, woher der Wind kommen soll, Spitze am Stand */
function wxArrowPath(x0,y0,x1,y1,head){
  var a=Math.atan2(y1-y0,x1-x0);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
  ctx.moveTo(x1,y1);ctx.lineTo(x1-head*Math.cos(a-0.5),y1-head*Math.sin(a-0.5));ctx.moveTo(x1,y1);ctx.lineTo(x1-head*Math.cos(a+0.5),y1-head*Math.sin(a+0.5));
}
function wxStroke(x0,y0,x1,y1,head){
  ctx.lineCap='round';ctx.lineJoin='round';
  [[pal.surface,5],['#1E6FD9',2.4]].forEach(function(st){ctx.strokeStyle=st[0];ctx.lineWidth=st[1];wxArrowPath(x0,y0,x1,y1,head);ctx.stroke()});
}
function wxDrawSeat(o,s,v){
  var w=wxSeatWind(o);if(typeof w!=='number'||v.z<14.5)return;
  var r=(w*Math.PI)/180,L=40,sx=Math.sin(r),sy=-Math.cos(r),R=16;
  wxStroke(s.x+sx*(R+L),s.y+sy*(R+L),s.x+sx*R,s.y+sy*R,7);
}
function wxDrawPlace(){
  var p=S.placing;if(!p||!p.wind)return;var s=toScr(p.wind.lat,p.wind.lon),cx=W/2,cy=H/2;
  if(Math.hypot(cx-s.x,cy-s.y)<12)return;
  wxStroke(cx,cy,s.x,s.y,10);
  ctx.beginPath();ctx.arc(s.x,s.y,8,0,7);ctx.fillStyle=pal.surface;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=pal.ink;ctx.stroke();
}
/* Zusatzzeilen in den Detailansichten */
function wxDetailRows(kind,o){return wxDetailRows0(kind,o)+(typeof shDetailRows==='function'?shDetailRows(kind,o):'')}
function wxDetailRows0(kind,o){
  if(kind!=='fac'&&!(o&&o.wx))return '';
  if(kind==='fac'&&!wxOn())return '';
  if(kind==='fac'){
    if(typeof SEATS==='undefined'||SEATS.indexOf(o.type)<0)return '';
    var r='';
    var sw=wxSeatWind(o);if(typeof sw==='number')r+='<dt>Gewünschte Windrichtung</dt><dd style="display:flex;align-items:center;gap:6px">'+wxArrow(sw,18)+'<span data-noi18n>'+wxDirName(sw)+' · '+Math.round(sw)+'°</span></dd>';
    if(WX.d&&WX.d.cur.w!=null){
      r+='<dt>Wind jetzt</dt><dd style="display:flex;align-items:center;gap:6px">'+wxArrow(WX.d.cur.d,18)+wxWindLine(WX.d.cur.w,WX.d.cur.d,WX.d.cur.g)+'</dd>';
      var a=Date.now()-WX.d.t>6*3600e3?{t:'Wetterdaten veraltet'}:WX.d.cur.w<4?{t:'Kaum Wind'}:wxSeatAdvice(sw,WX.d.cur.d);
      if(Date.now()-WX.d.t>90*60000)r+='<dt>Stand der Daten</dt><dd>'+wxAgeHtml()+'</dd>';
      if(a)r+='<dt>Hinweis</dt><dd><b>'+esc(a.t)+'</b></dd>';
      else r+='<dt>Hinweis</dt><dd class="hint">Trage bei der Einrichtung die gewünschte Windrichtung ein, dann bewertet die App den Wind.</dd>';
    }else r+='<dt>Wind jetzt</dt><dd class="hint">Keine Wetterdaten geladen.</dd>';
    return r;
  }
  var x=o.wx;if(x&&wxNum(x.w)&&wxNum(x.d))return '<dt>Wetter</dt><dd><span data-noi18n>'+(wxNum(x.t)?Math.round(x.t)+'° · ':'')+'</span>'+esc(wxCodeText(x.c))+'</dd><dt>Wind</dt><dd style="display:flex;align-items:center;gap:6px">'+wxArrow(x.d,18)+wxWindLine(x.w,x.d,wxNum(x.g)?x.g:null)+'</dd>';
  return '';
}
function wxCsv(k){var x=k.wx;if(!x)return ['','',''];return [wxNum(x.d)?wxDirName(x.d):'',wxNum(x.w)?String(Math.round(x.w)):'',wxNum(x.t)?String(x.t).replace('.',','):'']}
/* Wetter zum Zeitpunkt eines Eintrags mitspeichern (im Hintergrund, nur online) */
function wxAt(lat,lon,ts){
  var now=Date.now(),age=now-ts,la=wxRound(lat),lo=wxRound(lon),day=new Date(ts).toISOString().slice(0,10);
  var url;
  if(age<=6*864e5&&ts<=now+36e5)url=WX_CARD+'?latitude='+la+'&longitude='+lo+'&hourly='+WX_HOURLY+'&past_days=7&forecast_days=1&wind_speed_unit=kmh&timezone=UTC';
  else if(ts<now)url=WX_ARCH+'?latitude='+la+'&longitude='+lo+'&start_date='+day+'&end_date='+day+'&hourly='+WX_HOURLY+'&wind_speed_unit=kmh&timezone=UTC';
  else return Promise.resolve(null);
  return wxFetchJson(url,9000).then(function(j){
    var h=j.hourly||{},best=-1,bd=1e18;
    (h.time||[]).forEach(function(s,i){var t=new Date(s+'Z').getTime(),dd=Math.abs(t-ts);if(!isNaN(dd)&&dd<bd){bd=dd;best=i}});
    if(best<0||bd>90*60000||h.wind_speed_10m[best]==null)return null;
    return {at:ts,la:la,lo:lo,t:h.temperature_2m[best],w:h.wind_speed_10m[best],d:h.wind_direction_10m[best],g:h.wind_gusts_10m[best],p:h.precipitation[best],c:h.weather_code[best]};
  });
}
function wxKeep(d,o){var x=d&&d.wx;if(!x||typeof o.lat!=='number')return undefined;var ts=new Date(o.ts).getTime();
  if(!wxNum(x.at)||Math.abs(x.at-ts)>=2*3600000)return undefined;
  if(wxNum(x.la)&&(x.la!==wxRound(o.lat)||x.lo!==wxRound(o.lon)))return undefined;return x}
var wxTried={};
function wxAttach(coll,o){
  if(!wxOn()||(coll!=='kills'&&coll!=='sightings')||typeof o.lat!=='number'||typeof o.lon!=='number')return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
  var ts=new Date(o.ts).getTime();if(isNaN(ts))return;
  if(wxKeep(o,o))return;
  wxAt(o.lat,o.lon,ts).then(function(w){
    if(!w||!wxOn())return;
    var cur=G(coll).filter(function(x){return x.id===o.id})[0];if(!cur||cur.ts!==o.ts||cur.lat!==o.lat||cur.lon!==o.lon)return;
    var n=clone(cur);n.wx=w;return Store.put(coll,n,true).then(function(){if(typeof shAfterSave==='function')shAfterSave(coll,n)});
  }).catch(function(){});
}
/* Fehlende Wetterdaten nachholen (beim Start und wenn die Verbindung zurückkommt), höchstens 4 je Durchgang */
function wxBackfill(){
  if(!wxOn()||(typeof navigator!=='undefined'&&navigator.onLine===false)||S.mode==='cloud')return;
  var lim=Date.now()-30*864e5,n=0;
  ['kills','sightings'].forEach(function(c){(D[c]||[]).forEach(function(o){
    if(n>=4||wxTried[o.id]||o.demo||o.wx||typeof o.lat!=='number')return;var ts=new Date(o.ts).getTime();if(isNaN(ts)||ts<lim||ts>Date.now())return;
    wxTried[o.id]=1;n++;wxAttach(c,o)})});
}
window.addEventListener('online',function(){WX.err=0;wxRefresh(false);setTimeout(wxBackfill,2000)});
function wxSetCardHtml(){
  return '<div class="card"><h2 class="sec">Wetter und Wind</h2><p class="hint">Zeigt auf der Startseite, am Hochsitz und auf der Karte Wetter und Wind. Bei Abschüssen und Sichtungen wird das Wetter zum Zeitpunkt mitgespeichert. Dazu fragt die App open-meteo.com ab und sendet deinen Standort auf etwa 5 km gerundet, ohne Namen oder Konto.</p><div class="btnrow"><button class="btn" id="wxTog" type="button">'+(wxOn()?'Wetter ausschalten':'Wetter einschalten')+'</button></div></div>';
}
document.addEventListener('click',function(e){
  if(!e.target.closest||!e.target.closest('#wxTog'))return;
  guard(Store.setting({wxOff:wxOn()?true:false})).then(function(){if(wxOn())wxRefresh(true);try{wxMapUpdate()}catch(x){}});
});
setTimeout(function(){wxRefresh(false);wxBackfill()},1500);
setInterval(function(){if(!document.hidden)wxRefresh(false)},10*60000);

/* Reservierung: Warnung, wenn der vorhergesagte Wind im Zeitraum um mehr als 90° abweicht */
function wxResCheck(seatId,s,e){
  if(!wxOn()||!WX.d)return '';
  var m=typeof findFac==='function'?findFac(seatId):null,w=m?wxSeatWind(m):undefined;if(typeof w!=='number')return '';
  var hrs=WX.d.hr.filter(function(x){return x.ts+3600000>s.getTime()&&x.ts<e.getTime()&&x.w>=4});
  if(!hrs.length)return '';
  var bad=hrs.filter(function(x){return wxDev(w,x.d)>90});if(!bad.length)return '';
  var worst=bad.reduce(function(a,x){return wxDev(w,x.d)>wxDev(w,a.d)?x:a});
  return '<span>Windwarnung:</span> <span data-noi18n>'+bad.length+'/'+hrs.length+' h · '+wxDirName(worst.d)+' '+Math.round(worst.w)+' km/h, '+Math.round(wxDev(w,worst.d))+'°</span> <span>Abweichung von der gewünschten Windrichtung</span> <span data-noi18n>('+wxDirName(w)+').</span>';
}

document.addEventListener('click',function(e){
  if(!e.target.closest||!e.target.closest('.types[data-f="type"]')||!S.form)return;
  setTimeout(function(){var b=$('#wxSeatBox');if(b&&S.form)b.hidden=SEATS.indexOf(S.form.d.type)<0},0);
});
