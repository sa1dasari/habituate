const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const m of ['','light']){const p=await b.newPage({viewport:{width:1000,height:900},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/seg131.html'+(m?'?light':''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);
await p.screenshot({path:__dirname+'/../131-segmented-glide'+(m?'-light':'')+'.png',fullPage:true});}await b.close();})();
