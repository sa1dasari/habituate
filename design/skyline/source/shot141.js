const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const defs0=[['1','134-skyline-switch-and-tab-pill',1000],['2','135-plan-details-screen',1300],['3','136-stats-plan-tile',480],['4','138-plan-cancel-link',1300]];
const defs=[['x','141-tab-icons-insights-profile',1000]];for(const [k,n,w] of defs)for(const m of ['','light']){const p=await b.newPage({viewport:{width:w,height:1000},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/tab141.html?'+(m?'light':''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(800);
await p.screenshot({path:__dirname+'/../'+n+(m?'-light':'')+'.png',fullPage:true});}await b.close();})();
