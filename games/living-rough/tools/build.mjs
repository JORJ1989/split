// Bundles js/*.js into one self-contained HTML file: dist/living-rough.html
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const root=new URL('..',import.meta.url).pathname;
const order=['core','data','items2','maps','backstories','citygen','buses','interiors2','interiors','places','sim','audio','figures','citydetail','life','terrain','world3d','poses','fx3d','interior3d','staging','stage','player','minigames','mapview','phone','icons','ui','main'];
let js="import * as THREE from 'three';\n";
for(const f of order){
  const src=readFileSync(root+'js/'+f+'.js','utf8').split('\n').filter(l=>!/^import .* from '.*';\s*$/.test(l)).map(l=>l.replace(/^export /,'')).join('\n');
  js+='\n// ---- '+f+'.js ----\n'+src+'\n';
}
{const seen={};for(const m of js.matchAll(/^(?:const|let|function|class) ([A-Za-z_$][\w$]*)/gm)){if(seen[m[1]])throw new Error('duplicate top-level name in bundle: '+m[1]);seen[m[1]]=1;}}
if(/^\s*(import|export) /m.test(js.split('\n').slice(1).join('\n')))throw new Error('unstripped import/export left in bundle');
const html=readFileSync(root+'index.html','utf8').replace('<script type="module" src="js/main.js"></script>',()=>'<script type="module">\n'+js+'</script>');
mkdirSync(root+'dist',{recursive:true});writeFileSync(root+'dist/living-rough.html',html);writeFileSync(root+'dist/bundle.mjs',js);
console.log('built dist/living-rough.html',(html.length/1024).toFixed(1)+' KB');
