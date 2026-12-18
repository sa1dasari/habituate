const {chromium}=require('playwright');const fs=require('fs');
const box=(x,top,w,h,dx,dy,f,sd,tp)=>`<path d="M${x+w},${top+h}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${sd}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${f}"/><path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${tp}"/>`;
const cloud=(x,y,sc,c,op)=>`<g transform="translate(${x} ${y}) scale(${sc})" fill="${c}" opacity="${op}"><ellipse cx="80" cy="60" rx="70" ry="32"/><ellipse cx="130" cy="40" rx="55" ry="36"/><ellipse cx="55" cy="45" rx="42" ry="30"/></g>`;
const lit=(r,c)=>c===0||r===2||(c===2&&r>=2);
const tower=(mono)=>{const x=292,top=250,w=330,fh=110,n=5,dx=110,dy=62;let t=mono?`<path d="M${x+w},${top+n*fh}l${dx},${-dy}V${top-dy}l${-dx},${dy}H${x}V${top}l${dx},${-dy}h${w}Z" fill="#fff"/>`.replace(/^.*$/,`<path d="M${x},${top}l${dx},${-dy}h${w}l0,${n*fh}l${-dx},${dy}H${x}Z" fill="#fff"/>`):box(x,top,w,n*fh,dx,dy,'#16245E','#0B1440','#2E3F94');
 for(let r=0;r<n;r++)for(let c=0;c<3;c++){const L=lit(r,c);const px=x+24+c*104,py=top+r*fh+18;
  if(mono){ if(L)t+=`<rect x="${px}" y="${py}" width="74" height="74" rx="10" fill="#000"/>`; }
  else t+=`<rect x="${px}" y="${py}" width="74" height="74" rx="10" fill="${L?'#FFD369':'#1F2F72'}"/>`}
 return t};
const art=(mono)=>`<g transform="translate(512 512) scale(1.0) translate(-512 -340)">${mono?'':''}${mono?'':'<g></g>'}${tower(mono)}</g>`;
const sky=(mono)=>mono?`<circle cx="770" cy="215" r="105" fill="#fff"/>`:`<circle cx="770" cy="215" r="105" fill="#FFE28A"/>`+cloud(60,130,1.55,'#FFFFFF',1)+cloud(30,560,1.2,'#FFF6EA',.95);
const grad=`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F7BDC"/><stop offset="1" stop-color="#FF9F66"/></linearGradient></defs>`;
const wrapSvg=(inner)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${inner}</svg>`;
const S=0.62,sc=(inner)=>`<g transform="translate(512 512) scale(${S}) translate(-512 -512)">${inner}</g>`;
const baseY=512+(974-512)*S; // foreground tower base after scaling
const files={
 'icon.png':wrapSvg(grad+`<rect width="1024" height="1024" fill="url(#g)"/>`+sky(false)+art(false)+`<rect y="975" width="1024" height="49" fill="#0B1440"/>`),
 'android-icon-background.png':wrapSvg(grad+`<rect width="1024" height="1024" fill="url(#g)"/><rect y="${baseY}" width="1024" height="${1024-baseY}" fill="#0B1440"/>`),
 'android-icon-foreground.png':wrapSvg(sc(sky(false)+art(false))),
 'android-icon-monochrome.png':wrapSvg(sc(`<mask id="m"><rect width="1024" height="1024" fill="#fff"/></mask>`+sky(true)+art(true)))
};
(async()=>{const b=await chromium.launch();for(const [n,svg] of Object.entries(files)){const p=await b.newPage({viewport:{width:1024,height:1024}});await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);await p.screenshot({path:n,omitBackground:n!=='icon.png'&&n!=='android-icon-background.png'});await p.close();}
// preview board of android masks
const b64=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');const pv=(l)=>`<div style="display:flex;gap:16px">${['50%','28%','12%'].map(r=>`<div style="width:160px;height:160px;border-radius:${r};overflow:hidden;position:relative;background:#999"><img src="${b64('android-icon-background.png')}" style="position:absolute;inset:0;width:100%"><img src="${b64('android-icon-foreground.png')}" style="position:absolute;inset:0;width:100%"></div>`).join('')}</div>`;
const p=await b.newPage({viewport:{width:560,height:220}});await p.setContent(`<body style="margin:0;background:#0F1216;padding:16px;font:700 12px sans-serif;color:#F2C14E">ANDROID ADAPTIVE ICON · CIRCLE, SQUIRCLE, ROUNDED SQUARE MASKS${pv()}</body>`);await p.waitForTimeout(500);await p.screenshot({path:'android-masks.png'});await b.close();})();
