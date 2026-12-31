const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const m of ['','light']){const p=await b.newPage({viewport:{width:1290,height:1010},deviceScaleFactor:1.5});
await p.goto('file://'+__dirname+'/toast.html'+(m?'?m=light':''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);await p.screenshot({path:__dirname+'/toast'+(m?'-light':'')+'.png',fullPage:true});}await b.close();})();
