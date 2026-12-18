const shade=(h,p)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+p*2.55)));return '#'+[f(r),f(g),f(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const bg=(a,b,id)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#${id})"/>`;
// box: front w x h at (x, top) with side dx,dy
const box=(x,top,w,h,dx,dy,f,sd,tp)=>`<path d="M${x+w},${top+h}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${sd}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${f}"/><path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${tp}"/>`;
const NAVY={f:'#1B2A66',s:'#0E1740',t:'#33449A'};
// D: rising sun + chunky tower
const wrap=(inner,cy)=>`<g transform="translate(512 512) scale(1.2) translate(-512 -${cy})">${inner}</g>`;
const towerD=(win,off)=>{let s=box(352,330,230,460,92,52,NAVY.f,NAVY.s,NAVY.t);const fh=92;for(let i=1;i<5;i++)s+=`<line x1="352" x2="582" y1="${330+i*fh}" y2="${330+i*fh}" stroke="${NAVY.s}" stroke-width="5"/>`;
  for(let i=0;i<5;i++)for(let k=0;k<2;k++){const lit=i<3;s+=`<rect x="${352+46+k*100}" y="${330+i*fh+26}" width="56" height="40" rx="4" fill="${lit?win:off}"/>`}return s};
const D=()=>bg('#0B1030','#2A2F63','gd')+`<circle cx="512" cy="760" r="330" fill="#F2C14E"/><rect y="930" width="1024" height="94" fill="#0B1030"/>`+wrap(towerD('#FFE9B0','#2C3B86'),534).replace('scale(1.2)','scale(1.05)');
const D2=()=>bg('#2F7BDC','#FF9F66','gd2')+`<circle cx="512" cy="760" r="330" fill="#FFE28A"/><rect y="930" width="1024" height="94" fill="#1B2430"/>`+wrap(towerD('#FFE28A','#3A4A6E'),534).replace('scale(1.2)','scale(1.05)');
const E=()=>bg('#0B1030','#2A2F63','ge')+wrap((()=>{const x=292,top=250,w=330,fh=110,n=5;let s=box(x,top,w,n*fh,110,62,NAVY.f,NAVY.s,NAVY.t);
 const lit=(r,c)=>c===0||r===2||(c===2&&r>=2);
 for(let r=0;r<n;r++)for(let c=0;c<3;c++)s+=`<rect x="${x+28+c*104}" y="${top+r*fh+22}" width="66" height="66" rx="8" fill="${lit(r,c)?'#F2C14E':'#25337A'}"/>`;return s})(),530).replace('scale(1.2)','scale(1.1)');
const G=()=>bg('#0B1030','#2A2F63','gg')+wrap((()=>{const x=352,w=230,dx=92,dy=52,base=800,fh=92,n=5;const topY=base-n*fh;let s='';const lift=44,sy=topY-lift-fh;
 s+=`<rect x="${x}" y="${sy+fh}" width="${w}" height="${lift}" fill="#F2C14E"/><path d="M${x+w},${sy+fh}l${dx},${-dy}V${topY-dy}l${-dx},${dy}Z" fill="#B98E2C"/>`;
 s+=box(x,topY,w,n*fh,dx,dy,'#1B2A66','#0E1740','#33449A');
 for(let i=1;i<n;i++)s+=`<line x1="${x}" x2="${x+w}" y1="${topY+i*fh}" y2="${topY+i*fh}" stroke="#0E1740" stroke-width="5"/>`;
 return s+box(x,sy,w,fh,dx,dy,'#F2C14E','#B98E2C','#FFE28A')})(),500).replace('scale(1.2)','scale(1.1)');
module.exports={D,D2,E,G};
