const box=(x,top,w,h,dx,dy,f,sd,tp)=>`<path d="M${x+w},${top+h}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${sd}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${f}"/><path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${tp}"/>`;
function mk(o){return ()=>{const id='g'+o.id;let s=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.a}"/><stop offset="1" stop-color="${o.b}"/></linearGradient>${o.glow?`<radialGradient id="${id}r" cx="50%" cy="108%" r="75%"><stop offset="0" stop-color="${o.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${o.glow}" stop-opacity="0"/></radialGradient>`:''}</defs><rect width="1024" height="1024" fill="url(#${id})"/>${o.glow?`<rect width="1024" height="1024" fill="url(#${id}r)"/>`:''}`;
 const x=292,top=250,w=330,fh=110,n=5,dx=110,dy=62;let t=box(x,top,w,n*fh,dx,dy,o.f,o.s,o.t);
 const lit=(r,c)=>c===0||r===2||(c===2&&r>=2);
 for(let r=0;r<n;r++)for(let c=0;c<3;c++){const L=lit(r,c);t+=`<rect x="${x+24+c*104}" y="${top+r*fh+18}" width="74" height="74" rx="10" fill="${L?o.lit:o.off}"/>`}
 return s+(o.sky?o.sky():'')+`<g transform="translate(512 512) scale(${o.sc||1.06}) translate(-512 -${o.cy||528})">${t}</g>`}}
const cloud=(x,y,sc,c,op)=>`<g transform="translate(${x} ${y}) scale(${sc})" fill="${c}" opacity="${op}"><ellipse cx="80" cy="60" rx="70" ry="32"/><ellipse cx="130" cy="40" rx="55" ry="36"/><ellipse cx="55" cy="45" rx="42" ry="30"/></g>`;
const star=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#EAF0FF" opacity=".9"/>`;
const S1=mk({id:7,a:'#2F7BDC',b:'#FF9F66',f:'#16245E',s:'#0B1440',t:'#2E3F94',lit:'#FFD369',off:'#1F2F72',sc:1.0,cy:340,
 sky:()=>`<circle cx="770" cy="215" r="105" fill="#FFE28A"/>`+cloud(60,130,1.55,'#FFFFFF',1)+cloud(30,560,1.2,'#FFF6EA',.95)+`<rect y="975" width="1024" height="49" fill="#0B1440"/>`});
const S2=mk({id:8,a:'#0B1030',b:'#2A2F63',f:'#14B8A6',s:'#0B7F73',t:'#5EEAD4',lit:'#FFD369',off:'#2AC4B2',
 sky:()=>`<circle cx="800" cy="205" r="70" fill="#F4EFD8"/><circle cx="832" cy="185" r="64" fill="#10173F"/>`+star(150,170,9)+star(300,110,7)+star(900,430,8)+star(120,520,7)+star(930,640,6)+cloud(60,700,1.2,'#8FA2FF',.2)});
const S3=mk({id:9,a:'#2B3A8C',b:'#FF8A5C',f:'#16245E',s:'#0B1440',t:'#2E3F94',lit:'#FFD369',off:'#1F2F72',
 sky:()=>`<circle cx="512" cy="760" r="330" fill="#FFD369" opacity=".95"/>`+cloud(40,200,1.3,'#FFE7D0',.85)+cloud(650,330,1.05,'#FFE7D0',.8)});
module.exports={S1,S2,S3};
