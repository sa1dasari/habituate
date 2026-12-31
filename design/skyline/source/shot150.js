const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const l of [false,true]){const p=await b.newPage({viewport:{width:1960,height:1000},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/b150.html'+(l?'?light':''));await p.waitForTimeout(1200);
await p.screenshot({path:__dirname+'/../150-share-real-history-names'+(l?'-light':'')+'.png',fullPage:true});}
await b.close()})();
