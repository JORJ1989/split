'use strict';
/* ===== RACE CIRCUIT SCENERY ===== */
{
  const hw=TRK.hw, P=TRK.pts, N=TRK.N, C={x:TRK.cx,z:TRK.cz};
  addFlat('lot',TRK.cx,.04,TRK.cz,2600,2600,0,rgb(0x5f9b47));
  // pavement apron around the circuit (runoff and pit area), no grass inside it
  P.forEach((p,i)=>{const q=P[(i+1)%N]; addFlat('lot',(p.x+q.x)/2,.052,(p.z+q.z)/2,2*(hw+APRON),p.len+4,p.h,rgb(0x3b3e45));});
  const nrm=(p)=>[-Math.cos(p.h),Math.sin(p.h)];           // right-hand side of the direction of travel
  const outSide=p=>{const n=nrm(p); return Math.sign(n[0]*(p.x-C.x)+n[1]*(p.z-C.z))||1;};
  P.forEach((p,i)=>{                                       // kerbs and crash walls
    const q=P[(i+1)%N], ux=Math.sin(p.h), uz=Math.cos(p.h), n=nrm(p), mx_=(p.x+q.x)/2, mz_=(p.z+q.z)/2;
    for(const side of [-1,1]){
      let o=side*(hw-.7);
      addFlat('paint',mx_+n[0]*o,.105,mz_+n[1]*o,1.4,p.len+.2,p.h,rgb(i%2?0xd22b2b:0xf2f2f2));
      o=side*(hw+1.6); const wx=mx_+n[0]*o, wz=mz_+n[1]*o;
      addBox('solid',wx,.55,wz,.9,1.1,p.len+.5,p.h,rgb(i%4<2?0xdcdcdc:0xc1121f));
      addSolid(wx,wz,.45,p.len/2+.5,p.h,1.2);
    }
  });
  const at=(i,lat,fwd=0)=>{const p=P[i%N], n=nrm(p); return [p.x+n[0]*lat+Math.sin(p.h)*fwd, p.z+n[1]*lat+Math.cos(p.h)*fwd];};
  // chequered start / finish line and gantry
  const s0=P[0];
  for(let r=0;r<2;r++) for(let c=0;c<20;c++){
    const [x,z]=at(0,-hw+1.3*(c+.5),r*1.3);
    addFlat('paint',x,.11,z,1.3,1.3,s0.h,rgb((r+c)%2?0x101010:0xf4f4f4));
  }
  for(const side of [-1,1]){const [x,z]=at(0,side*(hw+3.5)); addBox('solid',x,4.5,z,1.2,9,1.2,s0.h,rgb(0x8a8f98)); addSolid(x,z,.6,.6,s0.h,9);}
  {
    const [x,z]=at(0,0); addBox('solid',x,9,z,2*(hw+3.5)+1.2,1.8,1.2,s0.h,rgb(0x23262d));
    const f=[Math.sin(s0.h)*.75,Math.cos(s0.h)*.75];
    addSign(x+f[0],9,z+f[1],11,1.5,s0.h,'START / FINISH'); addSign(x-f[0],9,z-f[1],11,1.5,s0.h,'START / FINISH');
  }
  // grandstands with crowds
  const crowd=[0xd22b2b,0x2a6fd8,0xf2c230,0xf2f2f2,0x2ac86a,0xe07a2a,0x7a3ad8];
  function stand(i,len){
    const p=P[i%N], side=outSide(p), n=nrm(p), ux=Math.sin(p.h), uz=Math.cos(p.h);
    for(let t=0;t<5;t++){
      const lat=side*(hw+8+t*2.8), x=p.x+n[0]*lat, z=p.z+n[1]*lat, h=(t+1)*1.6;
      addBox('solid',x,h/2,z,2.8,h,len,p.h,rgb(t%2?0xb8bcc4:0xa9adb5)); addSolid(x,z,1.4,len/2,p.h,h);
      for(let k=0;k<len/1.1;k++){ if(rnd()<.12) continue;
        const f=(k*1.1)-len/2+.6; addBox('solid',x+ux*f,h+.45,z+uz*f,.6,.9,.55,p.h,rgb(pick(crowd)));
      }
    }
    const rl=side*(hw+8+2*2.8), rx=p.x+n[0]*(rl+4), rz=p.z+n[1]*(rl+4);
    addBox('solid',rx,10.2,rz,13,.5,len+4,p.h,rgb(0x2b2f38));
    for(const f of [-len/2,0,len/2]) for(const s2 of [side*(hw+7),side*(hw+22)]){const x=p.x+n[0]*s2+ux*f,z=p.z+n[1]*s2+uz*f; addCyl('solid',x,0,z,.35,10,rgb(0x8a8f98),6);}
    const sx=p.x+n[0]*(side*(hw+7)), sz=p.z+n[1]*(side*(hw+7));
    addSign(sx,9.4,sz,12,1.8,Math.atan2(-side*n[0],-side*n[1]),'GRANDSTAND');
  }
  stand(0,70); stand(Math.floor(N*.27),44); stand(Math.floor(N*.52),44); stand(Math.floor(N*.78),44);
  // trees on both sides of the circuit, kept clear of the walls and stands
  const clearOf=(x,z,d)=>{for(const p of P) if(Math.hypot(x-p.x,z-p.z)<d) return false; return true;};
  for(let k=0;k<1500;k++){
    const p=P[Math.floor(rnd()*N)], n=nrm(p), d=(rnd()<.5?-1:1)*(hw+rr(40,rnd()<.6?260:150));
    const x=p.x+n[0]*d, z=p.z+n[1]*d;
    if(z<-4440||x>4950||!clearOf(x,z,hw+APRON)) continue;
    plantTree(x,z,rr(.8,1.4));
  }
  for(let k=0;k<26;k++){                                   // mountains behind
    const a=k/26*TAU+rnd()*.2, r=1000+rnd()*120, s=.7+rnd()*.7;
    addCone(TRK.cx+Math.cos(a)*r,0,TRK.cz+Math.sin(a)*r,170*s,230*s,jit(0x6f7f8f),6);
  }
}
const worldVerts=finalizeChunks();
