/** Seeded RNG and small maths helpers. No DOM, no Three.js. */
export class RNG{
  constructor(s){this.s=(s>>>0)||1;}
  next(){let a=this.s=(this.s+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
  range(a,b){return a+this.next()*(b-a);}
  int(a,b){return a+Math.floor(this.next()*(b-a+1));}
  pick(arr){return arr[Math.floor(this.next()*arr.length)];}
  chance(p){return this.next()<p;}
}
export function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function hash3(a,b,c){let h=(a>>>0)^Math.imul(b|0,0x9E3779B1)^Math.imul(c|0,0x85EBCA6B);h=Math.imul(h^h>>>16,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);return(h^h>>>16)>>>0;}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const clampi=(v,a,b)=>Math.max(a,Math.min(b,v|0));
