const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1260,height:620},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/screens.html?s=rd-wd',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(800);await p.screenshot({path:__dirname+'/wd.png'});await b.close();})();
