const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const m of ['','light']){const p=await b.newPage({viewport:{width:1260,height:1010},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/screens.html?s=rd-lf'+(m?'&m=light':''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(800);await p.screenshot({path:__dirname+'/lf'+(m?'-light':'')+'.png'});}await b.close();})();
