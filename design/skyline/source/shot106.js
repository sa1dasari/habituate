const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [q,o] of [['rd-pw&p=yearly','pwy'],['rd-pw&p=lifetime','pwl'],['rd-pw&p=monthly','pwm'],['rd-pw&p=yearly&m=light','pwy-light'],['rd-pw&v=browse&p=yearly','pwb']]){
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});p.on('pageerror',e=>console.log(o,e.message));
await p.goto('file://'+__dirname+'/screens.html?s='+q,{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(900);
await p.screenshot({path:__dirname+'/'+o+'.png'});await p.close();}
await b.close();})();
