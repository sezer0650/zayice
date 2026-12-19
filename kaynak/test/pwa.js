const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const srv=spawn('python3',['-m','http.server','8781','--bind','127.0.0.1'],{cwd:'dist/mobil',stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
const b=await chromium.launch();const ctx=await b.newContext();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8781/');await p.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true),null,{timeout:20000});await p.waitForTimeout(1500);
await ctx.setOffline(true);await p.reload();await p.click('#horaryBtn');await p.waitForSelector('#hrGo');await p.click('#hrGo');await p.waitForSelector('#hrPrompt',{timeout:30000});
console.log('internetsiz soru haritası tamam');console.log('HATALAR',errs);await b.close();srv.kill();process.exit(errs.length?1:0)})().catch(e=>{console.log('HATA',e.message);process.exit(1)});
