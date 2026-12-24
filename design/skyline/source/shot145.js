const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const l of [false,true]){const p=await b.newPage({viewport:{width:2120,height:1000},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/b145.html'+(l?'?light':''));await p.waitForTimeout(1200);
await p.screenshot({path:__dirname+'/../145-target-met-popup'+(l?'-light':'')+'.png',fullPage:true});}
await b.close()})();
