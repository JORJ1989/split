'use strict';
/* ===== FLORA: 10 real tree species, 50 real plant species, each tied to a quarter of the map ===== */
const trunk=(x,z,r,h,c,seg=6)=>addCyl('solid',x,0,z,r,h,rgb(c),seg);
const lump=(x,y,z,r,h,c,seg=7)=>addCone(x,y,z,r,h,jit(c),seg);
const TREES=[
  // 0 London plane: flaking pale trunk, wide rounded crown
  (x,z,s)=>{trunk(x,z,.55*s,5*s,0xb9b39a); lump(x,3.5*s,z,5.2*s,3.2*s,0x4e8f3a); lump(x,5.8*s,z,3.8*s,4*s,0x5a9c43); addCircle(x,z,.9*s,5*s);},
  // 1 red maple: dense oval crown that turns red in autumn
  (x,z,s)=>{const c=pick([0x3f8a3a,0xb5382b,0xd9772b,0x4a9440]); trunk(x,z,.5*s,4.2*s,0x6f6256); lump(x,3*s,z,4.2*s,3.6*s,c); lump(x,5.4*s,z,3*s,4.2*s,c); addCircle(x,z,.8*s,4*s);},
  // 2 northern red oak: heavy trunk, very broad dome
  (x,z,s)=>{trunk(x,z,.8*s,5*s,0x5b4a3a,7); lump(x,3.4*s,z,6.6*s,3.4*s,0x3a7a35,8); lump(x,5.8*s,z,4.8*s,3.6*s,0x2f6b2f,8); addCircle(x,z,1.2*s,5*s);},
  // 3 eastern white pine: tall tiered conifer
  (x,z,s)=>{trunk(x,z,.45*s,9*s,0x5a4535,5); for(let i=0;i<4;i++) lump(x,(3+i*2.8)*s,z,(4.4-i*.95)*s,3.8*s,0x2f6a46,7); addCircle(x,z,.8*s,9*s);},
  // 4 quaking aspen: slim white trunk, narrow gold-green crown
  (x,z,s)=>{trunk(x,z,.3*s,6.5*s,0xe9e6da,5); lump(x,4*s,z,2.6*s,3.2*s,0x9bbb3f,6); lump(x,6.4*s,z,2*s,3.6*s,0xb3c94a,6); addCircle(x,z,.5*s,6*s);},
  // 5 weeping willow: short trunk and a drooping skirt of leaves
  (x,z,s)=>{trunk(x,z,.65*s,3.4*s,0x6a5a46); lump(x,.6*s,z,5.6*s,6.4*s,0x8fb85a,8); lump(x,4.4*s,z,2.6*s,3*s,0x9cc468,7); addCircle(x,z,.9*s,3.4*s);},
  // 6 coconut palm: leaning slim trunk, fronds and a coconut cluster
  (x,z,s)=>{trunk(x,z,.36*s,8*s,0x9a7a4a,5); const ry=rnd()*3;
    addRoof(x,7.6*s,z,8.4*s,1.8*s,8.4*s,ry,jit(0x37a35a)); addRoof(x,8.2*s,z,5.4*s,1.4*s,5.4*s,ry+.8,jit(0x2f8f4e));
    addBox('solid',x,7.4*s,z,1*s,.7*s,1*s,ry,rgb(0x5a3f22)); addCircle(x,z,.6*s,7.5*s);},
  // 7 Monterey cypress: gnarled trunk, flat wind-swept crown
  (x,z,s)=>{trunk(x,z,.7*s,4.5*s,0x6d5a49,6); lump(x,4*s,z,6.4*s,2.6*s,0x2f5a38,8); lump(x+1.6*s,5.4*s,z-1*s,4*s,2.2*s,0x3a6a40,7); addCircle(x,z,1*s,4.5*s);},
  // 8 Joshua tree: forked arms tipped with spiky tufts
  (x,z,s)=>{trunk(x,z,.55*s,3.6*s,0x7d6a52,5); const r=rnd()*3;
    for(const a of [0,2.1,4.2]){const ax=x+Math.cos(r+a)*1.7*s, az=z+Math.sin(r+a)*1.7*s;
      addBox('solid',(x+ax)/2,3.8*s,(z+az)/2,2.2*s,.4*s,.4*s,-(r+a),rgb(0x7d6a52)); lump(ax,3.7*s,az,1.4*s,1.5*s,0x8fa05a,6);}
    lump(x,3.4*s,z,1.5*s,1.6*s,0x8fa05a,6); addCircle(x,z,.7*s,4*s);},
  // 9 honey mesquite: low twisted trunk, wide ferny canopy
  (x,z,s)=>{trunk(x,z,.45*s,2.4*s,0x5a4632,5); lump(x,2*s,z,5.4*s,2.6*s,0x7d9a4a,8); lump(x+1*s,3.4*s,z+.6*s,3.4*s,2*s,0x6f8d42,7); addCircle(x,z,.8*s,2.4*s);}
];
const TREE_SET=[[0,1],[1,2,3,4,5],[6,7],[8,9]];
function plantTree(x,z,s){const set=TREE_SET[quadOf(x,z)]; TREES[set[Math.floor(rnd()*set.length)]](x,z,s);}

// plant forms. each takes (x,z,size,main colour,accent colour)
const FORM={
  tuft:(x,z,s,c)=>{for(let i=0;i<4;i++){const a=i*1.6+rnd(); lump(x+Math.cos(a)*.35*s,0,z+Math.sin(a)*.35*s,.22*s,(1+rnd()*.5)*s,c,4);}},
  flower:(x,z,s,c,d)=>{for(let i=0;i<2;i++){const px=x+(i-.5)*.5*s,pz=z+rnd()*.4*s;
    addCyl('solid',px,0,pz,.05*s,.9*s,rgb(0x3f7a35),4); lump(px,.85*s,pz,.32*s,.28*s,c,6); lump(px,1.05*s,pz,.12*s,.12*s,d||c,5);}},
  bush:(x,z,s,c,d)=>{lump(x,0,z,.95*s,1.1*s,c,6); lump(x+.35*s,0,z-.2*s,.65*s,1.5*s,c,5); if(d) for(let i=0;i<3;i++) lump(x+Math.cos(i*2.1)*.6*s,.7*s,z+Math.sin(i*2.1)*.6*s,.22*s,.25*s,d,4);},
  agave:(x,z,s,c)=>{for(let i=0;i<6;i++){const a=i*1.05; lump(x+Math.cos(a)*.45*s,0,z+Math.sin(a)*.45*s,.28*s,1.5*s,c,4);} lump(x,0,z,.4*s,1.8*s,c,4);},
  saguaro:(x,z,s,c)=>{addCyl('solid',x,0,z,.5*s,5*s,rgb(c),7); const r=rnd()*3;
    for(const k of [-1,1]){const ax=x+Math.cos(r)*k*1.4*s, az=z-Math.sin(r)*k*1.4*s;
      addBox('solid',(x+ax)/2,2.4*s,(z+az)/2,1.4*s,.5*s,.5*s,r,rgb(c)); addCyl('solid',ax,2.4*s,az,.3*s,1.8*s*(1+k*.15),rgb(c),6);} addCircle(x,z,.8*s,5*s);},
  barrel:(x,z,s,c,d)=>{addCyl('solid',x,0,z,.55*s,.95*s,rgb(c),8); lump(x,.9*s,z,.3*s,.2*s,d||0xe8c74a,5);},
  pear:(x,z,s,c,d)=>{for(let i=0;i<3;i++){const a=i*2.1; addBox('solid',x+Math.cos(a)*.5*s,.55*s+i*.1*s,z+Math.sin(a)*.5*s,.9*s,.9*s,.14*s,a,jit(c)); lump(x+Math.cos(a)*.5*s,1.05*s,z+Math.sin(a)*.5*s,.14*s,.2*s,d||0xc23a6a,4);}},
  cholla:(x,z,s,c)=>{for(let i=0;i<4;i++){const a=i*1.6; addCyl('solid',x+Math.cos(a)*.35*s,0,z+Math.sin(a)*.35*s,.2*s,(1.1+i*.25)*s,jit(c),5);} lump(x,1.1*s,z,.5*s,.5*s,0xe2d9a0,5);},
  ocotillo:(x,z,s,c,d)=>{for(let i=0;i<6;i++){const a=i*1.05; lump(x+Math.cos(a)*.25*s,0,z+Math.sin(a)*.25*s,.09*s,(3.2+i%2)*s,0x8a7a4a,4);} lump(x,3.2*s,z,.3*s,.5*s,d||0xd9382b,5);},
  fern:(x,z,s,c)=>{for(let i=0;i<5;i++){const a=i*1.26; lump(x+Math.cos(a)*.4*s,0,z+Math.sin(a)*.4*s,.9*s,.55*s,c,5);}},
  reed:(x,z,s,c,d)=>{for(let i=0;i<4;i++){const px=x+(i%2)*.35*s,pz=z+(i>>1)*.35*s; addCyl('solid',px,0,pz,.05*s,2.2*s,rgb(c),4); addCyl('solid',px,1.7*s,pz,.1*s,.5*s,rgb(d||0x6b4a2a),5);}},
  vine:(x,z,s,c,d)=>{lump(x,0,z,1.2*s,.35*s,c,6); if(d) for(let i=0;i<4;i++) lump(x+Math.cos(i*1.6)*.6*s,.25*s,z+Math.sin(i*1.6)*.6*s,.18*s,.2*s,d,5);},
  fan:(x,z,s,c)=>{addCyl('solid',x,0,z,.2*s,.7*s,rgb(0x7a6a44),4); lump(x,.5*s,z,1.5*s,1.3*s,c,8);},
  plume:(x,z,s,c,d)=>{lump(x,0,z,.7*s,.9*s,c,6); for(let i=0;i<4;i++) lump(x+Math.cos(i*1.6)*.3*s,1.2*s,z+Math.sin(i*1.6)*.3*s,.12*s,1.5*s,d||0xf2eee0,4);},
  corn:(x,z,s,c,d)=>{for(let i=0;i<4;i++){const px=x+(i%2)*.7*s,pz=z+(i>>1)*.7*s; addCyl('solid',px,0,pz,.09*s,2.3*s,rgb(c),4); lump(px,1.6*s,pz,.5*s,.5*s,0x6aa845,4); lump(px,2.3*s,pz,.12*s,.4*s,d||0xd8c05a,4);}}
};
// [name, quarter (0 downtown, 1 countryside, 2 coast, 3 desert), form, main colour, accent colour, size]
const PLANTS=[
 ['Dandelion',0,'flower',0xf2d330,0xf7e46a,.8],['White Clover',0,'tuft',0x5aa04a,0xffffff,.5],['Hosta',0,'fern',0x4f8f6a,0,.9],
 ['English Ivy',0,'vine',0x2f6b3a,0,1],['Boxwood',0,'bush',0x2f6a3a,0,1],['Hydrangea',0,'bush',0x4f8a45,0x7a9be8,1.1],
 ['Tulip',0,'flower',0xd8334a,0xf5a0b0,.9],['Daylily',0,'flower',0xf08a24,0xf9b866,1],['Lavender',0,'bush',0x7e8f6e,0x9b72c4,.8],
 ['Black-eyed Susan',0,'flower',0xf2b01e,0x4a2f1c,.9],['Kentucky Bluegrass',0,'tuft',0x6fae52,0,.6],['Rose',0,'bush',0x3f7a3a,0xd8334a,1],['Forsythia',0,'bush',0x6a9a3a,0xf5e03a,1.3],
 ['Goldenrod',1,'flower',0xe6b422,0xf2d24a,1.2],["Queen Anne's Lace",1,'flower',0xf2f0e6,0xffffff,1.1],['Purple Coneflower',1,'flower',0xb25ca8,0x7a3a1c,1],
 ['Sunflower',1,'flower',0xf2c01e,0x4a2f1c,2],['Cattail',1,'reed',0x5a8a3a,0x6b4a2a,1],['Switchgrass',1,'tuft',0xb8a35a,0,1.8],
 ['Red Clover',1,'flower',0xc7527a,0xe08aa8,.6],['Chicory',1,'flower',0x6f8ae0,0x9bb0f0,1.1],['Wild Bergamot',1,'flower',0xb06ac0,0xd09ae0,1],
 ['Bracken Fern',1,'fern',0x5a8a3a,0,1.4],['Blackberry Bramble',1,'bush',0x4a7a32,0x3a1f3a,1.3],['Common Milkweed',1,'flower',0xe08aa8,0xf0b0c4,1.3],['Corn',1,'corn',0x5a9a3a,0xd8c05a,1],
 ['Sea Oats',2,'tuft',0xd9c47a,0,1.6],['Beach Morning Glory',2,'vine',0x4a8a4a,0xb06ad0,1],['Sea Lavender',2,'flower',0x7a9a8a,0xb08ad8,.9],
 ['Beach Rose',2,'bush',0x4a7a3a,0xe86a9a,1],['Saw Palmetto',2,'fan',0x3f8a4a,0,1],['Bougainvillea',2,'bush',0x4a8a3a,0xe0307a,1.4],
 ['Hibiscus',2,'bush',0x3a7a3a,0xe8283a,1.2],['Sea Grape',2,'bush',0x5a9a4a,0x8a3a6a,1.3],['Pampas Grass',2,'plume',0x9ab05a,0xf2eee0,1.4],
 ['Spanish Bayonet',2,'agave',0x5a8a4a,0,1.1],['Seaside Goldenrod',2,'flower',0xe6b422,0xf2d24a,1.1],['Bird of Paradise',2,'flower',0x3f7a4a,0xf08a24,1.4],
 ['Saguaro',3,'saguaro',0x4f8a50,0,1.2],['Prickly Pear',3,'pear',0x5a9a5a,0xc23a6a,1],['Barrel Cactus',3,'barrel',0x5a9a5a,0xe8c74a,1],
 ['Teddy Bear Cholla',3,'cholla',0x8aa860,0,1],['Century Plant',3,'agave',0x7aa88a,0,1.6],['Creosote Bush',3,'bush',0x7a8a4a,0xf2d330,1.2],
 ['Ocotillo',3,'ocotillo',0x7a6a4a,0xd9382b,1],['Desert Marigold',3,'flower',0xf2c01e,0xf7e46a,.8],['Brittlebush',3,'bush',0x9ab08a,0xf2c01e,1],
 ['Soaptree Yucca',3,'agave',0x8aa86a,0,1.3],['Big Sagebrush',3,'bush',0x8a9a8a,0,1.2],['Sand Verbena',3,'flower',0xd860a8,0xf09ad0,.6]
];
const PLANT_BY_Q=[[],[],[],[]];
PLANTS.forEach((p,i)=>PLANT_BY_Q[p[1]].push(i));
const plantGrid=new Map();            // for the field guide: which species are near the player
function putPlant(i,x,z,k){
  const p=PLANTS[i]; FORM[p[2]](x,z,p[5]*k,p[3],p[4]||undefined);
  const key=ck(Math.floor(x/CELL),Math.floor(z/CELL)); let a=plantGrid.get(key); if(!a){a=[];plantGrid.set(key,a);} a.push([x,z,i]);
}

// 50 real bird species, 12 or 13 per quarter. [name, quarter, size, body, accent, behaviour]
const BIRDS=[
 ['Rock Pigeon',0,.8,0x8a8f9a,0x4a8a7a,'walk'],['House Sparrow',0,.5,0x8a6a4a,0x4a3a2a,'fly'],['European Starling',0,.7,0x2a2a35,0x7a6aa0,'fly'],
 ['Peregrine Falcon',0,1,0x5a6a7a,0xe8e0d0,'soar'],['Northern Cardinal',0,.7,0xc8262a,0x2a1a1a,'fly'],['American Robin',0,.75,0x5a5a60,0xd8683a,'walk'],
 ['Blue Jay',0,.8,0x3a6ac0,0xf0f0f0,'fly'],['Mourning Dove',0,.8,0xb09a88,0x6a5a4a,'walk'],['Chimney Swift',0,.6,0x4a4a4a,0x2a2a2a,'fly'],
 ['American Crow',0,1.1,0x1a1a20,0x2a2a35,'fly'],['Black-capped Chickadee',0,.5,0x8a8a90,0x1a1a1a,'fly'],['House Finch',0,.55,0x8a6a5a,0xc8403a,'fly'],["Cooper's Hawk",0,1.1,0x5a6a8a,0xd8b090,'soar'],
 ['Bald Eagle',1,1.8,0x4a3422,0xf4f4f4,'soar'],['Red-tailed Hawk',1,1.4,0x7a5a3a,0xc8603a,'soar'],['Wild Turkey',1,1.9,0x5a4030,0xb03030,'walk'],
 ['Barn Swallow',1,.6,0x2a3a6a,0xd8884a,'fly'],['Eastern Bluebird',1,.65,0x3a6ad0,0xd8884a,'fly'],['American Goldfinch',1,.55,0xf2d330,0x1a1a1a,'fly'],
 ['Red-winged Blackbird',1,.8,0x1a1a20,0xd8302a,'fly'],['Canada Goose',1,1.6,0x6a5a4a,0x1a1a1a,'fly'],['Great Blue Heron',1,1.6,0x6a7a9a,0xe8e8f0,'soar'],
 ['Barn Owl',1,1.1,0xe0c89a,0xf4f0e8,'soar'],['Ring-necked Pheasant',1,1.3,0x9a6a3a,0x2a6a5a,'walk'],['Eastern Meadowlark',1,.8,0x8a7a4a,0xf2d330,'fly'],['Turkey Vulture',1,1.6,0x2a2420,0xc84a3a,'soar'],
 ['Brown Pelican',2,1.7,0x7a6a5a,0xf0e8c8,'soar'],['Herring Gull',2,1.2,0xe8e8ee,0x8a96a8,'soar'],['Laughing Gull',2,1.1,0xe8e8ee,0x2a2a35,'soar'],
 ['Royal Tern',2,1,0xf0f0f4,0xe8802a,'soar'],['Sanderling',2,.55,0xc8c8cc,0x6a6a70,'walk'],['Osprey',2,1.5,0x5a4030,0xf4f4f4,'soar'],
 ['Great Egret',2,1.5,0xf8f8f8,0xf2c02a,'soar'],['Black Skimmer',2,1.1,0x1a1a20,0xe8e8e8,'soar'],['Magnificent Frigatebird',2,1.9,0x1a1a20,0xd8302a,'soar'],
 ['Roseate Spoonbill',2,1.5,0xf2a0b8,0xe05a7a,'fly'],['Double-crested Cormorant',2,1.3,0x1a1a20,0xe8982a,'fly'],['Ruddy Turnstone',2,.6,0x8a5a3a,0xe8e8e8,'walk'],
 ['Greater Roadrunner',3,1.2,0x6a5a4a,0xe8e0d0,'walk'],['Golden Eagle',3,1.8,0x5a3a22,0xd8a850,'soar'],['Cactus Wren',3,.7,0x8a6a4a,0xf0e8d8,'fly'],
 ["Gambel's Quail",3,.8,0x7a8a9a,0xb0502a,'walk'],["Harris's Hawk",3,1.4,0x3a2a22,0xb0502a,'soar'],['Gila Woodpecker',3,.8,0xb0a088,0x1a1a1a,'fly'],
 ['Common Raven',3,1.4,0x14141a,0x2a2a38,'fly'],['Verdin',3,.45,0x8a9a9a,0xf2d330,'fly'],['Phainopepla',3,.75,0x1a1a24,0xd8302a,'fly'],
 ['Burrowing Owl',3,.8,0x9a7a52,0xf0e8d0,'walk'],['Vermilion Flycatcher',3,.6,0xd82a2a,0x2a1a1a,'fly'],["Anna's Hummingbird",3,.4,0x3a8a5a,0xd8305a,'fly']
];
