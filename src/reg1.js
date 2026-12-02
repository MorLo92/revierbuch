const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();
const mk=async(extra={})=>{const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true,permissions:['geolocation'],geolocation:{latitude:49.9755,longitude:5.933},...extra});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return [c,p]};
const seed=(p,d,lang)=>p.addInitScript(([d,l])=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('revierbuch.welcome','1');if(d)localStorage.setItem('revierbuch.v1',JSON.stringify(d));if(l)localStorage.setItem('revierbuch.lang',l);sessionStorage.setItem('seeded','1')}},[d,lang]);
const tab=async(p,t)=>{await p.evaluate(t=>document.querySelector('#tabs button[data-t="'+t+'"]').click(),t);await p.waitForTimeout(300)};
const toast=p=>p.evaluate(()=>document.getElementById('toast').textContent);
// 1 Import
let [c,p]=await mk();await seed(p,null);await p.goto('http://localhost:8778/');await p.waitForTimeout(1200);
const bad={app:'revierbuch',markers:[{id:'a',type:'zzz',name:'x',lat:49.9,lon:5.9},{id:'b',type:'kanzel',name:'ok',lat:49.97,lon:5.93},{id:'c',type:'kanzel'}],kills:[{id:'k1',species:'Rehwild'},{id:'k2',species:'Rehwild',ts:'2026-11-01T10:00:00Z',lat:49.9,lon:5.9,weight:20,sex:'m',age:'ad'}],sightings:'nope',settings:{myLots:[99999,'x',101]}};
fs.writeFileSync('bad.json',JSON.stringify(bad));
await tab(p,'data');await p.setInputFiles('#fileIn','bad.json');await p.waitForTimeout(800);
console.log('1 import:',await toast(p));
fs.writeFileSync('bad2.json','{oops');await p.setInputFiles('#fileIn','bad2.json');await p.waitForTimeout(500);console.log('1b broken json:',await toast(p));
fs.writeFileSync('bad3.json','null');await p.setInputFiles('#fileIn','bad3.json');await p.waitForTimeout(500);console.log('1c null:',await toast(p));
// CSV export no crash
const dl=await p.evaluate(async()=>{try{document.querySelector('#expCsv').click();await new Promise(r=>setTimeout(r,500));return document.getElementById('toast').textContent}catch(e){return 'ERR '+e.message}});console.log('1d csv:',dl);
// lot input
await p.fill('#addNo','1e2');await p.click('#addLot');await p.waitForTimeout(400);console.log('10 lot 1e2:',await toast(p));
console.log('errs',p.errs);await c.close();
// 2 Track recover
[c,p]=await mk();await seed(p,null);await p.goto('http://localhost:8778/');await p.waitForTimeout(1200);
await tab(p,'map');
const startOk=await p.evaluate(()=>{const e=[...document.querySelectorAll('button,[data-q]')].find(x=>/Track starten/i.test(x.textContent));if(e){e.click();return true}return false});
console.log('2 start button on map?',startOk);
if(!startOk){await tab(p,'start');await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>/Track starten/i.test(x.textContent)).click())}
await p.waitForTimeout(1500);
for(let i=1;i<=5;i++){await c.setGeolocation({latitude:49.9755+i*0.0004,longitude:5.933+i*0.0004});await p.waitForTimeout(1300)}
const pts=await p.evaluate(()=>{const r=JSON.parse(localStorage.getItem('revierbuch.trkrec')||'null');return r?r.pts.length:null});console.log('2 saved pts before reload:',pts);
// 3 GPS pill
await p.click('#stGps');await p.waitForTimeout(300);console.log('3 gps pill toast:',await toast(p),'| state:',await p.textContent('#stGps'));
await p.reload();await p.waitForTimeout(1500);
console.log('2 after reload tracks:',await p.evaluate(()=>{try{return Object.keys(localStorage).filter(k=>/trk|track/i.test(k)).map(k=>k+':'+localStorage.getItem(k).length).join(',')}catch(e){return e.message}}));
console.log('errs',p.errs);await c.close();
await b.close()})();
