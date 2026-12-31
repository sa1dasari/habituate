const box=(x,top,w,h,dx,dy,f,sd,tp)=>`<path d="M${x+w},${top+h}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${sd}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${f}"/><path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${tp}"/>`;
function mk(o){return ()=>{const id='g'+o.id;let s=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.a}"/><stop offset="1" stop-color="${o.b}"/></linearGradient>${o.glow?`<radialGradient id="${id}r" cx="50%" cy="108%" r="75%"><stop offset="0" stop-color="${o.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${o.glow}" stop-opacity="0"/></radialGradient>`:''}</defs><rect width="1024" height="1024" fill="url(#${id})"/>${o.glow?`<rect width="1024" height="1024" fill="url(#${id}r)"/>`:''}`;
 const x=292,top=250,w=330,fh=110,n=5,dx=110,dy=62;let t=box(x,top,w,n*fh,dx,dy,o.f,o.s,o.t);
 const lit=(r,c)=>c===0||r===2||(c===2&&r>=2);
 for(let r=0;r<n;r++)for(let c=0;c<3;c++){const L=lit(r,c);t+=`<rect x="${x+24+c*104}" y="${top+r*fh+18}" width="74" height="74" rx="10" fill="${L?o.lit:o.off}"/>`}
 return s+`<g transform="translate(512 512) scale(1.06) translate(-512 -${o.cy||528})">${t}</g>`}}
const E1=mk({id:1,a:'#0B1030',b:'#2A2F63',f:'#1F3080',s:'#101A4E',t:'#3A4DB0',lit:'#F2C14E',off:'#243586'});
const E2=mk({id:2,a:'#12123A',b:'#3A2A66',glow:'#FF8A5C',f:'#26307F',s:'#141A4F',t:'#4254B5',lit:'#FFD369',off:'#2B3787'});
const E3=mk({id:3,a:'#06302F',b:'#0E5A56',f:'#0F7F78',s:'#095550',t:'#1FA096',lit:'#FFD369',off:'#118079'});
module.exports={E1,E2,E3};
