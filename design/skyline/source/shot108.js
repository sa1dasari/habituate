const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1640,height:930},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/screens.html?s=rd-wm',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);await p.screenshot({path:__dirname+'/wm.png'});await b.close();})();
