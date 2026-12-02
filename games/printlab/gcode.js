const UNIT=100;
const LAYER_HEIGHT=.003;
const circle=(cx,cy,r,n=28)=>{const points=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return points};
const polygon=points=>[...points,points[0]];
function profile(z,points){for(let i=1;i<points.length;i++){if(z<=points[i][0]){const [z0,r0]=points[i-1],[z1,r1]=points[i],t=(z-z0)/(z1-z0);return r0+(r1-r0)*t}}return points.at(-1)[1]}
function diskFill(cx,cy,r,spacing=.13){const out=[];for(let y=-r*.76;y<=r*.76;y+=spacing){const half=Math.sqrt(Math.max(0,r*r-y*y))*.72;out.push([[cx-half,cy+y],[cx+half,cy+y]])}return out}
function gearLoop(cx,cy,r){const p=[];for(let i=0;i<=56;i++){const a=i/56*Math.PI*2,step=i%4,rr=r*(step===0||step===3?1:.84);p.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr])}return p}
function pathsFor(job,z,layer){const paths=[];const add=(p)=>{if(p.length>1)paths.push(p)};
 if(job.kind==='rocket'){
  const r=z<.88?profile(z,[[0,.25],[.86,.28],[.88,.25]]):Math.max(.008,.25*(1-(z-.88)/.38));if(r>.008){add(circle(0,0,r));if(z<.88)add(circle(0,0,Math.max(.06,r-.045)))}
  if(z<.43){for(let i=0;i<3;i++){const a=i*Math.PI*2/3,raw=[[.08,-.02],[.38,.02],[.26,.4],[.09,.32]].map(([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);add(polygon(raw))}}
  if(z<.35&&layer%2===0)diskFill(0,0,.16,.09).forEach(add);
 }else if(job.kind==='vase'){
  const outer=profile(z,[[0,.27],[.08,.39],[.2,.46],[.42,.52],[.65,.58],[.82,.53],[1.02,.43],[1.2,.31],[1.4,.27],[1.48,.29]]);
  const inner=Math.max(.12,outer-.075);add(circle(0,0,outer));add(circle(0,0,inner));if(z<.12)diskFill(0,0,outer-.1,.1).forEach(add);
 }else if(job.kind==='robot'){
  if(z<.22){for(const x of [-.34,.34]){add(circle(x,0,.13));if(layer%2===0)diskFill(x,0,.09,.08).forEach(add)}}
  else if(z<.69){for(const x of [-.38,.38])add(circle(x,0,.09))}
  else if(z<1.12){add(circle(0,0,.32));add(circle(0,0,.27));if(layer%3===0)diskFill(0,0,.2,.12).forEach(add)}
  else if(z<1.43){add(circle(0,0,.23));add(circle(0,0,.18));if(layer%3===0)diskFill(0,0,.12,.1).forEach(add)}
  else add(circle(0,0,.045));
 }else if(job.kind==='planter'){
  if(z<.69){const r=.38+.15*Math.min(1,z/.62);add(circle(0,0,r));add(circle(0,0,r-.075));if(z<.12)diskFill(0,0,r-.12,.12).forEach(add)}
  else{for(let i=0;i<7;i++){const a=i*Math.PI*2/7,r=i===0?0:.15;add(circle(Math.cos(a)*r,Math.sin(a)*r,.085))}}
 }else{
  if(z<.23){add(gearLoop(0,0,.52));add(circle(0,0,.13));add(gearLoop(.38,.3,.34));add(circle(.38,.3,.085));if(layer%3===0)diskFill(0,0,.32,.14).forEach(add)}
 }
 return paths;
}
export function buildGcode(job){
 const count=Math.ceil(job.height/LAYER_HEIGHT),lines=['; PRINT LAB · GENERATED TOOLPATH','G21','G90','M82','M104 S205','M140 S60','G28','G92 E0'];let extrusion=0;
 for(let layer=0;layer<count;layer++){
  const z=Math.min(job.height,(layer+.5)*LAYER_HEIGHT);lines.push(';LAYER:'+String(layer+1),'G0 Z'+(z*UNIT).toFixed(2)+' F900');
  for(const path of pathsFor(job,z,layer)){
   const [sx,sy]=path[0];lines.push('G0 X'+(sx*UNIT).toFixed(3)+' Y'+(sy*UNIT).toFixed(3)+' Z'+(z*UNIT).toFixed(2));
   for(let i=1;i<path.length;i++){const [x0,y0]=path[i-1],[x1,y1]=path[i],d=Math.hypot(x1-x0,y1-y0)*UNIT;extrusion+=d*.012;lines.push('G1 X'+(x1*UNIT).toFixed(3)+' Y'+(y1*UNIT).toFixed(3)+' E'+extrusion.toFixed(4)+' F1800')}
  }
 }
 lines.push('M104 S0','M140 S0','G0 X0 Y0 Z180','M84');return lines.join('\n');
}
export function parseGcode(source){
 const segments=[];let x=0,y=0,z=0,e=0,layer=0;
 for(const line of source.split('\n')){
  if(line.startsWith(';LAYER:')){layer=Number(line.slice(7))||layer;continue}
  if(!line.startsWith('G0 ')&&!line.startsWith('G1 '))continue;
  const next={x,y,z,e};for(const token of line.match(/[XYZE][-+]?(?:\d+\.?\d*|\.\d+)/g)||[]){const key=token[0].toLowerCase();next[key]=Number(token.slice(1))}
  if(line.startsWith('G1 ')&&next.e>e){const a={x:x/UNIT,y:z/UNIT,z:y/UNIT},b={x:next.x/UNIT,y:next.z/UNIT,z:next.y/UNIT};if(Math.hypot(b.x-a.x,b.z-a.z)>.0001)segments.push({a,b,layer})}
  x=next.x;y=next.y;z=next.z;e=next.e;
 }
 return segments;
}
export function layerCount(job){return Math.ceil(job.height/LAYER_HEIGHT)}
