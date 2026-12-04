const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:880,height:600},deviceScaleFactor:2});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/screens.html?s=rd-tl',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(800);await p.screenshot({path:__dirname+'/tl.png'});await b.close();})();
