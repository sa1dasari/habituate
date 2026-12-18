const box=(x,top,w,h,dx,dy,f,sd,tp)=>`<path d="M${x+w},${top+h}l${dx},${-dy}V${top-dy}l${-dx},${dy}Z" fill="${sd}"/><rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${f}"/><path d="M${x},${top}l${dx},${-dy}h${w}l${-dx},${dy}Z" fill="${tp}"/>`;
const cloud=(x,y,sc,c,op)=>`<g transform="translate(${x} ${y}) scale(${sc})" fill="${c}" opacity="${op}"><ellipse cx="80" cy="60" rx="70" ry="32"/><ellipse cx="130" cy="40" rx="55" ry="36"/><ellipse cx="55" cy="45" rx="42" ry="30"/></g>`;
const lit=(r,c)=>c===0||r===2||(c===2&&r>=2);
// generic tower: x front-left, base y, w, rows, cols, fh, litFn, colours
function T({x,base,w,rows,cols,fh,dx,dy,f,s,t,on,off,fn}){const top=base-rows*fh;let o=box(x,top,w,rows*fh,dx,dy,f,s,t);const cw=w/cols,ws=cw*.62,wh=fh*.58;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)o+=`<rect x="${x+c*cw+(cw-ws)/2}" y="${top+r*fh+(fh-wh)/2}" width="${ws}" height="${wh}" rx="${ws*.14}" fill="${fn(r,c)?on:off}"/>`;return o}
const NV={f:'#16245E',s:'#0B1440',t:'#2E3F94',on:'#FFD369',off:'#1F2F72'};
const grad=(id,a,b)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const word=(x,y,col,sub)=>`<text x="${x}" y="${y}" font-family="Nunito" font-weight="800" font-size="104" fill="${col}" letter-spacing="-1">Habituate</text><text x="${x+4}" y="${y+52}" font-family="Nunito" font-weight="700" font-size="34" fill="${sub}">Build your skyline, one floor a day.</text>`;
// F1: day sky, hero h tower left, wordmark right, small skyline behind
const F1=()=>grad('a','#2F7BDC','#FF9F66')+`<rect width="1024" height="500" fill="url(#a)"/><circle cx="905" cy="100" r="62" fill="#FFE28A"/>`+cloud(30,22,1.0,'#fff',.95)+cloud(905,250,.5,'#FFF1DE',.9)+
 // background mini towers (right)
 [[560,330,70,8],[650,290,70,10],[740,350,70,6],[830,310,70,9],[920,360,70,5]].map(([x,top,w,n],i)=>T({x,base:476,w,rows:n,cols:2,fh:(476-top)/n,dx:26,dy:15,f:'#27408F',s:'#1A2B6B',t:'#3A55B0',on:'#FFD369',off:'#2F4AA0',fn:(r,c)=>(r+c+i)%3===0})).join('')+
 T({x:96,base:476,w:190,rows:5,cols:3,fh:68,dx:68,dy:38,...NV,fn:lit})+
 `<rect y="476" width="1024" height="24" fill="#0B1440"/>`+
 `<text x="400" y="188" font-family="Nunito" font-weight="800" font-size="96" fill="#FFFFFF" stroke="#0B1440" stroke-width="0" letter-spacing="-1">Habituate</text><text x="404" y="238" font-family="Nunito" font-weight="700" font-size="30" fill="#FFFFFF">Build your skyline, one floor a day.</text>`;
// F2: night skyline of towers in category colours + wordmark centred
const cols=['#14B8A6','#FF8A5C','#F2C14E','#A78BFA','#14B8A6','#F2C14E','#FF8A5C'];
const sh=(h,p)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+p*2.55)));return '#'+[f(r),f(g),f(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
const F2=()=>grad('b','#0B1030','#2A2F63')+`<rect width="1024" height="500" fill="url(#b)"/>`+[...Array(34)].map((_,i)=>`<circle cx="${(i*151+40)%1000+10}" cy="${(i*67+20)%260+10}" r="${i%3?1.6:2.6}" fill="#dfe6ff" opacity=".7"/>`).join('')+`<circle cx="940" cy="70" r="30" fill="#F4EFD8"/><circle cx="954" cy="62" r="27" fill="#10173F"/>`+
 [[20,250,8],[150,330,5],[280,255,8],[410,300,6],[640,250,8],[770,320,5],[900,210,10]].map(([x,top,n],i)=>T({x,base:476,w:90,rows:n,cols:2,fh:(476-top)/n,dx:34,dy:20,f:cols[i],s:sh(cols[i],-24),t:sh(cols[i],18),on:'#FFE9B0',off:sh(cols[i],-34),fn:(r,c)=>r<(3+i%3)})).join('')+
 `<rect y="476" width="1024" height="24" fill="#0F1216"/>`+
 `<rect x="395" y="90" width="260" height="0" fill="none"/><text x="512" y="150" text-anchor="middle" font-family="Nunito" font-weight="800" font-size="96" fill="#F2F4F6" letter-spacing="-1" paint-order="stroke" stroke="#0B1030" stroke-width="10">Habituate</text><text x="512" y="196" text-anchor="middle" font-family="Nunito" font-weight="700" font-size="30" fill="#F2C14E" paint-order="stroke" stroke="#0B1030" stroke-width="8">Build your skyline, one floor a day.</text>`;
module.exports={F1,F2};
