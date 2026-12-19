const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const dev of ['desk','phone']){
const ctx=await b.newContext(dev==='phone'?{...devices['Pixel 7']}:{viewport:{width:1200,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(dev+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(dev+': '+m.text())});
await p.goto('file://'+process.cwd()+'/dist/zayice.html');
await p.click('#horaryBtn');await p.waitForSelector('#hrGo');
await p.fill('#hrQ','Başvurduğum işe alınacak mıyım?');await p.selectOption('#hrTopic','career');
await p.fill('#hrDate','2026-12-19');await p.fill('#hrTime','20:55');await p.fill('#hrCity','Ankara');await p.dispatchEvent('#hrCity','change');
await p.click('#hrGo');await p.waitForSelector('#hrPrompt',{timeout:30000});
const t=await p.$eval('#hrOut',e=>e.innerText);console.log(dev,'---\n'+t.slice(0,1800));
const ow=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('genişlik',ow);
await p.screenshot({path:`/tmp/hr_${dev}.png`,fullPage:false});
await p.click('#hrGo');await p.waitForTimeout(500);const hn=await p.$$eval('#hrHist [data-hr]',x=>x.length);console.log('geçmiş',hn);
// natal sonra
await p.click('#exampleBtn');await p.waitForFunction(()=>document.querySelector('#msg').textContent.includes('Hesaplandı'),null,{timeout:30000});
await p.click('.tab[data-tab=horary]');await p.waitForTimeout(300);if(!(await p.isVisible('#hrPrompt')))errs.push(dev+' natal sonrası horary kayboldu');
await ctx.close();}
console.log('HATALAR',errs);await b.close();process.exit(errs.length?1:0)})();
