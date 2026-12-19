const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const opt of [{viewport:{width:1200,height:900}},{...devices['Pixel 7']}]){const p=await (await b.newContext(opt)).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+process.cwd()+'/dist/zayice.html');await p.click('#exampleBtn');await p.waitForFunction(()=>document.querySelector('#msg').textContent.includes('Hesaplandı'),null,{timeout:30000});
const tabs=await p.$$eval('.tab',t=>t.map(x=>x.dataset.tab));for(const t of tabs){await p.click(`.tab[data-tab=${t}]`);await p.waitForTimeout(400);const n=await p.$eval('#p-'+t,e=>e.innerText.length);if(n<50)errs.push('boş sekme '+t);}
// ev sistemi regiomontanus
await p.evaluate(()=>{const s=document.querySelector('#hs');s.value='regiomontanus';s.dispatchEvent(new Event('change'));document.querySelector('#form').requestSubmit();});await p.waitForTimeout(1500);await p.click('.tab[data-tab=bati]');const txt=await p.$eval('#p-bati',e=>e.innerText);if(!/Regiomontanus/i.test(txt))errs.push('regiomontanus yazmıyor');
console.log('sekmeler',tabs.length);}
console.log('HATALAR',errs);await b.close();process.exit(errs.length?1:0)})();
