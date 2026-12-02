// Minimal STL reader (binary + ASCII). Returns Float32Array of triangle vertices in STL space (z up).
export function parseSTL(buffer){
 const u8=new Uint8Array(buffer);
 if(u8.length>=84){const dv=new DataView(buffer),n=dv.getUint32(80,true);if(84+n*50===u8.length&&n>0){const out=new Float32Array(n*9);for(let i=0;i<n;i++){const o=84+i*50+12;for(let k=0;k<9;k++)out[i*9+k]=dv.getFloat32(o+k*4,true)}return out}}
 const text=new TextDecoder().decode(u8),out=[],re=/vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g;let m;
 while((m=re.exec(text)))out.push(+m[1],+m[2],+m[3]);
 if(out.length<9||out.length%9)throw new Error('This file does not look like a valid STL.');
 return new Float32Array(out);
}
