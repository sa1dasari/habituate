const shade=(h,p)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+p*2.55)));return '#'+[f(r),f(g),f(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
// tower: front face left x, base y; returns svg
function tower({x,base,w,fh,dx,dy,n,lit,col,win='#FFE9B0',dark,cols=2,ww,wh}){let s='';const top=base-n*fh;
 s+=`<path d="M${x+w},${base}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${shade(col,-24)}"/>`;
 s+=`<rect x="${x}" y="${top}" width="${w}" height="${n*fh}" fill="${col}"/>`;
 for(let i=0;i<n;i++){const y=top+i*fh;if(i)s+=`<line x1="${x}" x2="${x+w}" y1="${y}" y2="${y}" stroke="${shade(col,-30)}" stroke-width="3"/>`;
  const isLit=i<lit;for(let k=0;k<cols;k++){const wx=x+w*((k+1)/(cols+1))-ww/2;s+=`<rect x="${wx}" y="${y+fh/2-wh/2}" width="${ww}" height="${wh}" rx="2" fill="${isLit?win:dark}"/>`}}
 s+=`<path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${shade(col,18)}"/>`;return s}
const star=(n)=>{let o='';for(let i=0;i<n;i++)o+=`<circle cx="${(i*337+90)%1000+12}" cy="${(i*211+60)%560+20}" r="${i%3?3:5}" fill="#dfe6ff" opacity="${0.35+(i%4)*0.15}"/>`;return o};
const bg=(a,b,id)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#${id})"/>`;
const A=()=>bg('#0B1030','#2A2F63','ga')+star(26)+`<circle cx="790" cy="230" r="58" fill="#F4EFD8"/><circle cx="822" cy="212" r="52" fill="#141a44"/>`+
 `<rect y="900" width="1024" height="124" fill="#161C36"/>`+tower({x:372,base:900,w:200,fh:44,dx:78,dy:44,n:17,lit:7,col:'#F2C14E',dark:'#6B4A38',ww:30,wh:20});
const B=()=>bg('#0B1030','#3A3F7A','gb')+star(22)+`<circle cx="830" cy="190" r="48" fill="#F4EFD8"/><circle cx="858" cy="174" r="44" fill="#18204e"/>`+
 `<rect y="900" width="1024" height="124" fill="#161C36"/>`+
 tower({x:196,base:900,w:150,fh:40,dx:58,dy:33,n:13,lit:5,col:'#14B8A6',dark:'#6B4A38',ww:24,wh:17})+
 tower({x:432,base:900,w:150,fh:40,dx:58,dy:33,n:17,lit:8,col:'#F2C14E',dark:'#6B4A38',ww:24,wh:17})+
 tower({x:668,base:900,w:150,fh:40,dx:58,dy:33,n:10,lit:4,col:'#A78BFA',dark:'#6B4A38',ww:24,wh:17});
const C=()=>bg('#FF9F66','#FFD9B8','gc')+`<circle cx="760" cy="250" r="74" fill="#FFE28A"/>`+
 `<rect y="900" width="1024" height="124" fill="#33415A"/>`+tower({x:372,base:900,w:200,fh:44,dx:78,dy:44,n:17,lit:7,col:'#2A3646',win:'#FFE28A',dark:'#4A5B73',ww:30,wh:20});
module.exports={A,B,C};
