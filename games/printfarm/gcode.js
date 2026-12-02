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
export function parseGcode(source,opts={}){
 const segments=[],ox=opts.origin?opts.origin[0]:0,oy=opts.origin?opts.origin[1]:0,fy=opts.flipY?-1:1;
 let x=0,y=0,z=0,e=0,layer=0,relE=false,relXYZ=false;
 for(let line of source.split('\n')){
  if(line.startsWith(';LAYER:')){layer=Number(line.slice(7))||layer;continue}
  const cut=line.indexOf(';');if(cut>=0)line=line.slice(0,cut);line=line.trim();if(!line)continue;
  const cmd=line.split(/\s+/,1)[0].toUpperCase();
  if(cmd==='M82'){relE=false;continue}if(cmd==='M83'){relE=true;continue}if(cmd==='G90'){relXYZ=false;continue}if(cmd==='G91'){relXYZ=true;continue}
  if(cmd==='G92'){for(const t of line.match(/[XYZE][-+]?(?:\d+\.?\d*|\.\d+)/gi)||[]){const k=t[0].toLowerCase(),v=Number(t.slice(1));if(k==='e')e=v;else if(k==='x')x=v;else if(k==='y')y=v;else z=v}continue}
  if(cmd!=='G0'&&cmd!=='G1')continue;
  const next={x,y,z};let de=0;
  for(const t of line.match(/[XYZE][-+]?(?:\d+\.?\d*|\.\d+)/gi)||[]){const k=t[0].toLowerCase(),v=Number(t.slice(1));
   if(k==='e')de=relE?v:v-e;else next[k]=relXYZ?next[k]+v:v}
  if(cmd==='G1'&&de>0){const a={x:(x-ox)/UNIT,y:z/UNIT,z:fy*(y-oy)/UNIT},b={x:(next.x-ox)/UNIT,y:next.z/UNIT,z:fy*(next.y-oy)/UNIT};if(Math.hypot(b.x-a.x,b.z-a.z)>.0001)segments.push({a,b,layer})}
  x=next.x;y=next.y;z=next.z;e=relE?e+de:e+de;
 }
 return segments;
}
// Reads any G-code file: bounds, layers, estimated time, filament use. Used for files loaded from disk / SD card.
export function analyzeGcode(source){
 const info={layers:0,height:0,seconds:0,filamentMm:0,grams:0,minX:1e9,minY:1e9,maxX:-1e9,maxY:-1e9,bed:null,machine:'',nozzleTemp:0,bedTemp:0,filamentDia:1.75};
 let x=0,y=0,z=0,e=0,f=1800,relE=false,relXYZ=false,markers=0;const zs=new Set();let est=0;
 for(let line of source.split('\n')){
  if(line.startsWith(';')){let m;
   if(line.startsWith(';LAYER:'))markers++;
   else if((m=line.match(/^;\s*PRINTLAB_BED:\s*([\d.]+)\s*x\s*([\d.]+)/)))info.bed=[+m[1],+m[2]];
   else if((m=line.match(/^;\s*PRINTLAB_MACHINE:\s*(.+)$/)))info.machine=m[1].trim();
   else if((m=line.match(/^;\s*PRINTLAB_NOZZLE_TEMP:\s*(\d+)/)))info.nozzleTemp=+m[1];
   else if((m=line.match(/^;\s*PRINTLAB_BED_TEMP:\s*(\d+)/)))info.bedTemp=+m[1];
   else if((m=line.match(/^;TIME:\s*(\d+)/)))est=+m[1];
   continue}
  const cut=line.indexOf(';');if(cut>=0)line=line.slice(0,cut);line=line.trim();if(!line)continue;
  const cmd=line.split(/\s+/,1)[0].toUpperCase();
  if(cmd==='M82'){relE=false;continue}if(cmd==='M83'){relE=true;continue}if(cmd==='G90'){relXYZ=false;continue}if(cmd==='G91'){relXYZ=true;continue}
  if(cmd==='M104'||cmd==='M109'){const m=line.match(/S(\d+)/i);if(m&&+m[1]>0&&!info.nozzleTemp)info.nozzleTemp=+m[1];continue}
  if(cmd==='M140'||cmd==='M190'){const m=line.match(/S(\d+)/i);if(m&&+m[1]>0&&!info.bedTemp)info.bedTemp=+m[1];continue}
  if(cmd==='G92'){for(const t of line.match(/[XYZE][-+]?(?:\d+\.?\d*|\.\d+)/gi)||[]){const k=t[0].toLowerCase(),v=Number(t.slice(1));if(k==='e')e=v;else if(k==='x')x=v;else if(k==='y')y=v;else z=v}continue}
  if(cmd!=='G0'&&cmd!=='G1')continue;
  const n={x,y,z};let de=0;
  for(const t of line.match(/[XYZEF][-+]?(?:\d+\.?\d*|\.\d+)/gi)||[]){const k=t[0].toLowerCase(),v=Number(t.slice(1));if(k==='f')f=v||f;else if(k==='e')de=relE?v:v-e;else n[k]=relXYZ?n[k]+v:v}
  const d=Math.hypot(n.x-x,n.y-y,n.z-z);if(d>0)info.seconds+=d/(f/60);
  if(cmd==='G1'&&de>0){info.filamentMm+=de;if(Math.hypot(n.x-x,n.y-y)>1e-4){info.minX=Math.min(info.minX,x,n.x);info.maxX=Math.max(info.maxX,x,n.x);info.minY=Math.min(info.minY,y,n.y);info.maxY=Math.max(info.maxY,y,n.y)}if(n.z>info.height)info.height=n.z;zs.add(Math.round(n.z*1000))}
  x=n.x;y=n.y;z=n.z;e+=de;
 }
 if(est>0)info.seconds=est;else info.seconds=Math.round(info.seconds*1.25+120);
 info.layers=markers>1?markers:zs.size;
 info.grams=info.filamentMm*Math.PI*(info.filamentDia/2)**2*1.24e-3;
 return info;
}
export function layerCount(job){return Math.ceil(job.height/LAYER_HEIGHT)}
