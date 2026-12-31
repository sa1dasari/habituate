const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.argv[3]||1640),height:+(process.argv[4]||930)},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/screens.html?s='+(process.argv[2]||'rd-wm')+'',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);await p.screenshot({path:__dirname+'/'+(process.argv[5]||'wm')+'.png'});await b.close();})();
