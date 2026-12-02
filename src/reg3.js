const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const th of ['light','dark']){
const c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
const d={markers:[{id:'m1',type:'kanzel',name:'Kanzel Eichberg',lat:49.9755,lon:5.933}],sightings:[{id:'s1',species:'Rehwild',count:3,sex:'u',cm:1,cf:1,cu:1,ts:new Date().toISOString(),lat:49.9755,lon:5.933,kanzelId:'m1',note:''}],kills:[],lots:[],settings:{hideExamples:true}};
await p.addInitScript(([d,t])=>{localStorage.setItem('revierbuch.welcome','1');localStorage.setItem('revierbuch.v1.tip1','1');localStorage.setItem('revierbuch.theme',t);localStorage.setItem('revierbuch.v1',JSON.stringify(d))},[d,th]);
await p.addInitScript(()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('revierbuch.lang','fr')}});
await p.goto('http://localhost:8778/');await p.waitForTimeout(1300);
await p.addStyleTag({content:'#toast{display:none!important}'});
await p.evaluate(()=>document.querySelector('#tabs button[data-t="hunt"]').click());await p.waitForTimeout(400);
await p.screenshot({path:`r_hunt_${th}.png`});
// open reservation form
const open=await p.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>/réserver|Reserv/i.test(x.textContent));if(e){e.click();return e.textContent.trim()}return null});
await p.waitForTimeout(500);console.log(th,'res button:',open);
await p.screenshot({path:`r_res_${th}.png`});
const m=await p.evaluate(()=>[...document.querySelectorAll('#sheet input')].map(i=>i.type+':'+Math.round(i.getBoundingClientRect().height)+'x'+Math.round(i.getBoundingClientRect().width)+(i.scrollWidth>i.clientWidth?' OVERFLOW':'')));
console.log(th,m.join(' '));
console.log('tabs overflow',await p.evaluate(()=>[...document.querySelectorAll('#tabs button')].map(b=>b.textContent+':'+(b.scrollWidth>b.clientWidth)).join(' ')));
await c.close()}
await b.close()})();
