/* Woodworking Sim — procedural textures */
const texCache={},endCache={};let TEX_ANISO=4;
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=TEX_ANISO;return t;}
function speckle(g,w,h,R,amt){const im=g.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){const n=(R()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(im,0,0);}
const rgb=(c,k=1,a)=>a==null?`rgb(${c[0]*k|0},${c[1]*k|0},${c[2]*k|0})`:`rgba(${c[0]*k|0},${c[1]*k|0},${c[2]*k|0},${a})`;
function boardTex(b){
 if(texCache[b.id])return texCache[b.id];
 const sp=SP[b.sp],R=rng(b.seed),ppi=Math.min(26,1700/b.L,560/b.W),cw=Math.max(64,Math.round(b.L*ppi)),ch=Math.max(24,Math.round(b.W*ppi));
 const knots=[],style=sp.tex||(sp.ply?'ply':'grain');
 const map=canvasTex(cw,ch,g=>{
  const B=sp.base,G=sp.grain;g.fillStyle=rgb(B);g.fillRect(0,0,cw,ch);
  if(style==='flat'){for(let i=0;i<cw*ch/40;i++){g.fillStyle=rgb(R()<.5?G:B,.9+R()*.2,.25);g.fillRect(R()*cw,R()*ch,1+R()*2,1+R()*2);}speckle(g,cw,ch,R,16);return;}
  if(style==='flake'){for(let i=0;i<cw*ch/90;i++){g.save();g.translate(R()*cw,R()*ch);g.rotate(R()*TAU);const k=.75+R()*.45;g.fillStyle=rgb(R()<.4?G:B,k,.85);g.fillRect(-ppi*(.6+R()*1.4),-ppi*(.2+R()*.3),ppi*(1.2+R()*2.4),ppi*(.4+R()*.5));g.restore();}speckle(g,cw,ch,R,20);return;}
  for(let i=0;i<14;i++){const y=R()*ch,h=(.1+R()*.6)*ppi,a=R()*.09;g.fillStyle=R()<.5?`rgba(255,240,220,${a})`:rgb(G,1,a);g.fillRect(0,y,cw,h);}
  if(sp.streak&&R()<.8){g.fillStyle='rgba(96,112,84,.35)';g.fillRect(0,R()*ch,cw,(.3+R())*ppi);}
  if(style==='stripe'){const n=Math.round(b.W*(sp.sw>.6?3.2:6));for(let i=0;i<n;i++){const y0=(i+R()*.6)*ch/n,th=(.2+R()*sp.sw)*ch/n,a1=R()*.4*ppi,f1=(.1+R()*.3)/ppi,p1=R()*6;g.beginPath();for(let x=0;x<=cw;x+=6){const y=y0+a1*Math.sin(x*f1+p1);x?g.lineTo(x,y):g.moveTo(x,y);}g.strokeStyle=rgb(G,1,.55+R()*.35);g.lineWidth=th;g.stroke();}}
  const nk=Math.floor(R()*(sp.knots||0)*b.L/14+(R()<(sp.knots||0)*.5?1:0));
  for(let i=0;i<nk;i++)knots.push({x:R()*cw,y:(.15+R()*.7)*ch,r:(.25+R()*.45)*ppi});
  const cath=[];if(sp.cath){const n=1+Math.floor(R()*b.L/20);for(let i=0;i<n;i++)cath.push({x:R()*cw,span:(3+R()*8)*ppi,depth:(.3+R()*.8)*ppi*(R()<.5?-1:1),yc:R()*ch});}
  const nl=Math.max(6,Math.round(b.W*(sp.dens||6)));
  for(let i=0;i<nl;i++){
   const y0=(i+R())*ch/nl,a1=R()*.25*ppi*(style==='ply'?4:1),f1=(.2+R()*.6)/ppi*(style==='ply'?.5:1),p1=R()*6.28,a2=R()*.08*ppi,f2=(1+R()*3)/ppi,p2=R()*6.28;
   g.beginPath();
   for(let x=0;x<=cw;x+=4){let y=y0+a1*Math.sin(x*f1+p1)+a2*Math.sin(x*f2+p2);
    for(const c of cath)y+=c.depth*Math.exp(-sq((x-c.x)/c.span))*Math.exp(-sq((y0-c.yc)/(ch*.6)));
    for(const k of knots){const dx=x-k.x,dy=y-k.y;y+=Math.sign(dy||1)*k.r*1.6*Math.exp(-(dx*dx)/(k.r*k.r*10))*Math.exp(-(dy*dy)/(k.r*k.r*12));}
    x?g.lineTo(x,y):g.moveTo(x,y);}
   g.strokeStyle=rgb(G,1,.14+R()*.42);g.lineWidth=.6+R()*(sp.lw||1);g.stroke();}
  if(sp.pores){const n=Math.round(cw*ch/60*sp.pores);g.fillStyle=rgb(G,.55,.33);for(let i=0;i<n;i++)g.fillRect(R()*cw,R()*ch,2+R()*6,.8+R()*.6);}
  if(sp.ray){const n=Math.round(cw*ch/300);for(let i=0;i<n;i++){g.fillStyle=`rgba(255,240,215,${.15+R()*.2})`;g.fillRect(R()*cw,R()*ch,3+R()*12,1+R()*1.5);}}
  for(const k of knots){const rg=g.createRadialGradient(k.x,k.y,0,k.x,k.y,k.r*1.3);rg.addColorStop(0,rgb(G,.42,.95));rg.addColorStop(.6,rgb(G,1,.75));rg.addColorStop(1,rgb(G,1,0));g.fillStyle=rg;g.beginPath();g.ellipse(k.x,k.y,k.r*1.3,k.r,0,0,TAU);g.fill();
   for(let j=1;j<=3;j++){g.beginPath();g.ellipse(k.x,k.y,k.r*j/3*1.2,k.r*j/3*.9,0,0,TAU);g.strokeStyle=rgb(G,.45,.45);g.lineWidth=1;g.stroke();}}
  speckle(g,cw,ch,R,14);
 });
 return texCache[b.id]={map,knots:knots.map(k=>({x:k.x/ppi,y:b.W-k.y/ppi,r:k.r/ppi}))};
}
function endTex(k){
 if(endCache[k])return endCache[k];const sp=SP[k];let s=7;for(const ch of k)s=s*31+ch.charCodeAt(0);const R=rng(s);
 const t=canvasTex(256,64,(g,w,h)=>{const B=sp.base,G=sp.grain;g.fillStyle=rgb(B,.84);g.fillRect(0,0,w,h);
  if(sp.ply){for(let i=0;i<5;i++){g.fillStyle=rgb(B,i%2?.78:.95);g.fillRect(0,i*h/5,w,h/5);g.fillStyle='rgba(60,40,20,.4)';g.fillRect(0,i*h/5,w,1);}}
  else if(sp.core){for(let i=0;i<w*h/12;i++){g.fillStyle=rgb(R()<.5?G:B,.7+R()*.3,.5);g.fillRect(R()*w,R()*h,1+R()*3,1+R()*2);}}
  else{const cx=R()*w,cy=h+20+R()*120;for(let rr=6;rr<420;rr+=2.5+R()*5){g.beginPath();g.arc(cx,cy,rr,0,TAU);g.strokeStyle=rgb(G,.78,.25+R()*.4);g.lineWidth=.8+R()*2;g.stroke();}}
  speckle(g,w,h,R,22);});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return endCache[k]=t;
}
let _bark=null;
function barkTex(){if(_bark)return _bark;const R=rng(42);_bark=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#4a3424';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){g.strokeStyle=`rgba(${20+R()*30|0},${14+R()*20|0},10,${.4+R()*.5})`;g.lineWidth=1+R()*3;g.beginPath();const x=R()*w;g.moveTo(x,0);g.lineTo(x+(R()-.5)*14,h);g.stroke();}for(let i=0;i<40;i++){g.fillStyle=`rgba(140,120,90,${.15+R()*.2})`;g.fillRect(R()*w,R()*h,2+R()*8,2+R()*5);}speckle(g,w,h,R,30);});_bark.wrapS=_bark.wrapT=THREE.RepeatWrapping;return _bark;}
const SHOPTEX={
 concrete:()=>{const t=canvasTex(1024,1024,(g,w,h)=>{const R=rng(5);g.fillStyle='#7d7870';g.fillRect(0,0,w,h);for(let i=0;i<140;i++){g.fillStyle=`rgba(${R()<.5?'40,35,30':'130,125,115'},${.03+R()*.08})`;g.beginPath();g.ellipse(R()*w,R()*h,10+R()*120,8+R()*70,R()*3,0,TAU);g.fill();}
  for(let i=0;i<10;i++){g.strokeStyle='rgba(40,36,32,.35)';g.lineWidth=1;g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<14;k++){x+=(R()-.5)*40;y+=(R()-.5)*40;g.lineTo(x,y);}g.stroke();}
  g.fillStyle='rgba(30,26,22,.5)';g.fillRect(0,0,w,3);g.fillRect(0,0,3,h);speckle(g,w,h,R,30);});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;},
 plaster:()=>{const t=canvasTex(512,512,(g,w,h)=>{const R=rng(8);g.fillStyle='#b9ad9a';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.fillStyle=`rgba(${R()<.5?'90,80,66':'220,212,196'},${.03+R()*.06})`;g.beginPath();g.ellipse(R()*w,R()*h,20+R()*90,15+R()*60,R()*3,0,TAU);g.fill();}speckle(g,w,h,R,12);});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;},
 block:()=>{const t=canvasTex(512,512,(g,w,h)=>{const R=rng(18);g.fillStyle='#8e8a82';g.fillRect(0,0,w,h);for(let r=0;r<4;r++)for(let c=0;c<3;c++){const x=c*w/2-(r%2)*w/4,y=r*h/4;g.fillStyle=`rgb(${128+R()*20|0},${124+R()*18|0},${116+R()*16|0})`;g.fillRect(x+3,y+3,w/2-6,h/4-6);g.fillRect(x+3+w*1.5,y+3,w/2-6,h/4-6);}speckle(g,w,h,R,26);});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;},
 peg:()=>canvasTex(960,440,(g,w,h)=>{const R=rng(9);g.fillStyle='#8d6a47';g.fillRect(0,0,w,h);speckle(g,w,h,R,14);g.fillStyle='rgba(28,18,10,.85)';for(let y=10;y<h;y+=20)for(let x=10;x<w;x+=20){g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();}}),
 bench:()=>canvasTex(1440,560,(g,w,h)=>{const R=rng(77),ppi=20,st=1.75*ppi;for(let y=0;y<h;y+=st){const t=R();g.fillStyle=`rgb(${214+t*24|0},${184+t*22|0},${140+t*20|0})`;g.fillRect(0,y,w,st);for(let i=0;i<9;i++){const y0=y+R()*st;g.beginPath();for(let x=0;x<=w;x+=8){const yy=y0+Math.sin(x*.004+i)*2+Math.sin(x*.03+i*3)*.6;x?g.lineTo(x,yy):g.moveTo(x,yy);}g.strokeStyle=`rgba(150,110,70,${.12+R()*.25})`;g.lineWidth=.6+R();g.stroke();}g.fillStyle='rgba(90,60,30,.3)';g.fillRect(0,y,w,1);}
  for(let i=0;i<34;i++){g.fillStyle=`rgba(${R()<.5?'70,45,25':'110,80,40'},${.05+R()*.12})`;g.beginPath();g.ellipse(R()*w,R()*h,4+R()*40,3+R()*18,R()*3,0,TAU);g.fill();}
  for(let i=0;i<16;i++){g.strokeStyle='rgba(40,40,45,.3)';g.lineWidth=1;g.beginPath();const x=R()*w,y=R()*h;g.moveTo(x,y);g.lineTo(x+(R()-.5)*120,y+(R()-.5)*30);g.stroke();}
  for(let i=0;i<50;i++){g.strokeStyle='rgba(60,35,20,.35)';g.lineWidth=1.5;const x=R()*w,y=R()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+R()*14,y+(R()-.5)*3);g.stroke();}
  g.fillStyle='rgba(20,12,6,.9)';for(let x=60;x<w;x+=120){g.beginPath();g.arc(x,480,7.5,0,TAU);g.fill();}speckle(g,w,h,R,10);}),
 rug:()=>canvasTex(512,256,(g,w,h)=>{const R=rng(3);g.fillStyle='#3d2f2a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){g.fillStyle=`rgba(${R()<.5?'90,40,30':'30,24,22'},.5)`;g.fillRect(0,y,w,2);}g.strokeStyle='#a2633a';g.lineWidth=8;g.strokeRect(18,18,w-36,h-36);g.strokeStyle='#d0a35a';g.lineWidth=3;g.strokeRect(34,34,w-68,h-68);speckle(g,w,h,R,18);}),
 sawdust:()=>{const t=canvasTex(256,256,(g,w,h)=>{const R=rng(12);g.clearRect(0,0,w,h);for(let i=0;i<2600;i++){const d=Math.hypot(R()*2-1,R()*2-1);const x=w/2+(R()-.5)*w*.9*d,y=h/2+(R()-.5)*h*.9*d;g.fillStyle=`rgba(${215+R()*30|0},${180+R()*30|0},${130+R()*30|0},${.5+R()*.5})`;g.fillRect(x,y,1+R()*2,1+R()*2);}});return t;},
 beam:()=>{const t=canvasTex(64,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,240,210,0)');gr.addColorStop(.5,'rgba(255,240,210,1)');gr.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},false);return t;}
};
