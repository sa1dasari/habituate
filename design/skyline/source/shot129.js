const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const m of ['','light']){const p=await b.newPage({viewport:{width:1700,height:900},deviceScaleFactor:1});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/tour129.html'+(m?'?light':''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);
await p.locator('#R').screenshot({path:__dirname+'/../129-tour-popup'+(m?'-light':'')+'.png'});}await b.close();})();
