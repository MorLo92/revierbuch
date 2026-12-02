const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('revierbuch.welcome','1');localStorage.setItem('revierbuch.v1.tip1','1')});
await p.goto('http://localhost:8778/');await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#tabs button[data-t="data"]').click());await p.waitForTimeout(300);
await p.setInputFiles('#fileIn','bad.json');await p.waitForTimeout(900);
console.log(await p.evaluate(()=>document.getElementById('toast').textContent));
const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('revierbuch.v1')));
console.log('markers',d.markers.map(m=>m.id),'kills',d.kills.map(k=>k.id),'myLots',d.settings.myLots,'errs',p.errs);
// toast pointer-events
console.log('toast pe',await p.evaluate(()=>getComputedStyle(document.getElementById('toast')).pointerEvents));
await b.close()})();
