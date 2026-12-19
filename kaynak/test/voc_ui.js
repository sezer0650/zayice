const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const opt of [{viewport:{width:1200,height:900},timezoneId:'Europe/Istanbul'},{...devices['Pixel 7'],timezoneId:'Europe/Istanbul'}]){const p=await (await b.newContext(opt)).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.clock.install({time:new Date('2026-12-19T19:30:00+03:00')});
await p.goto('file://'+process.cwd()+'/dist/zayice.html');await p.click('#horaryBtn');await p.waitForSelector('#hrVoc table',{timeout:30000});
console.log((await p.$eval('#hrVoc',e=>e.innerText)).slice(0,700));
await p.check('input[name=hrVocM][value="1"]');await p.waitForSelector('#hrVoc table');await p.selectOption('#hrVocDays','90');await p.waitForSelector('#hrVoc table',{timeout:30000});
console.log('90 gün satır',await p.$$eval('#hrVoc tbody tr',r=>r.length));
const ow=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('genişlik',ow);if(opt.viewport&&opt.viewport.width<500&&ow>420)errs.push('taşma');
await p.locator('#hrVocCard').screenshot({path:'/tmp/voc.png'});}
console.log('HATALAR',errs);await b.close();process.exit(errs.length?1:0)})();
