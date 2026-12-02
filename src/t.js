const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:360,height:740}})).newPage();
await p.addInitScript(()=>localStorage.setItem('revierbuch.welcome','1'));
await p.goto('http://localhost:8778/');await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const o=[];for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(e){continue}for(const r of rs){if(r.selectorText&&/tabs/.test(r.selectorText)&&/font/.test(r.cssText))o.push(r.cssText.slice(0,200))}}return o.join('\n')+'\n'+getComputedStyle(document.querySelector('#tabs button')).fontSize+' '+getComputedStyle(document.querySelector('#tabs button')).zoom}));
await b.close()})();
