const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [q,w,h,o] of [['rd-ft',820,700,'ft'],['rd-fs2',390,844,'fs2'],['rd-fs2&m=light',390,844,'fs2-light'],['rd-shf&v=tower',390,844,'shf-tower'],['rd-shf&v=sky',390,844,'shf-sky'],['rd-shf&v=tower&m=light',390,844,'shf-light'],['rd-cb',390,844,'cb'],['rd-cb&m=light',390,844,'cb-light']]){
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/screens.html?s='+q,{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(700);
p.on('pageerror',e=>console.log(o,e.message));
await p.screenshot({path:__dirname+'/'+o+'.png'});await p.close();}
await b.close();})();
