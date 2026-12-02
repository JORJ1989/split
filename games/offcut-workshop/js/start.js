/* ---------- start ---------- */
function freshWorld(){const R=rng((Date.now()&0xffffff)+7);
 const b1=newBoard(STOCK.find(s=>s.nm==='Pine 1×6'),R,{over:{L:30}}),p1=newPiece(b1,'bench');p1.marks.push({t:'line',px:8,py:0,dx:0,dy:1,kind:'cross',acc:1,w:.045});drawMarks(p1);p1.mesh.position.set(-3,BENCH_Y+b1.T/2,3);
 const b2=newBoard(STOCK.find(s=>s.nm==='Walnut 4/4 board'),R,{over:{L:16,W:5.5}}),p2=newPiece(b2,'bench');p2.mesh.position.set(20,BENCH_Y+b2.T/2,-6);
 const b3=newBoard(STOCK.find(s=>s.nm==='Red oak 1×2'),R,{over:{L:36}}),p3=newPiece(b3,'bench');p3.mesh.position.set(-10,BENCH_Y+b3.T/2,-8);settleAll();
 binSpawn(14,R);[[-80,184],[-86,160],[-150,196],[-92,206]].forEach(([x,z])=>floorScrap(R,x,z));
 SHOP.salvSpots.forEach(s=>buildSalvage(s,R));}
SHOP.rackSlots.forEach(s=>rackFill(s,RW));
let loadedSave=null;try{const s=localStorage.getItem('offcut-workshop-v2');if(s){loadedSave=restore(s);if(!pieces.length)loadedSave=null;}}catch(e){console.warn(e);loadedSave=null;}
if(!loadedSave){pieces.slice().forEach(disposePiece);pieces=[];asms.forEach(a=>scene.remove(a.g));asms=[];freshWorld();}
salvColliders();
mode=loadedSave&&loadedSave.mode==='bench'?'bench':'walk';resetOrbit();setPose(mode==='walk'?walkPose():orbitPose());
thumbInit($('#thc'));renderHotbar();renderInHand();uiMode();$('#bSnd').textContent=opt.muted?'Muted':'Sound';
if(!MOBILE){$('#drawer').classList.add('open');}renderDrawer();
renderer.setAnimationLoop(frame);
$('#load').remove();
setTimeout(()=>toast(loadedSave?'Welcome back — the shop is as you left it.':'You’re in the shop. Walk to the bench (WASD + mouse) or press B. Scraps are in the yellow-signed bin; salvage is in the back corner.',6500),500);
$('#tabOpen').addEventListener('click',()=>openDrawer());
