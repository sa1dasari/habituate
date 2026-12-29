const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const l of [false,true]){const p=await b.newPage({viewport:{width:1160,height:300},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/b148.html'+(l?'?light':''));await p.waitForTimeout(1200);
await p.screenshot({path:__dirname+'/../148-switch-states'+(l?'-light':'')+'.png',fullPage:true});}
await b.close()})();
