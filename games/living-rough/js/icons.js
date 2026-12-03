/** Drawn icons: one for every item and stat (SVG), and small pictograms for map markers (canvas). */
const DOC='r 6 3 12 18 #f0ece0;r 8 7 8 1 #777;r 8 10 8 1 #777;r 8 13 6 1 #777';
const ITEM_ICONS={
  sandwich:'p 3,17 12,5 21,17 #d8b070;r 3 15 18 3 #6a9a4a',beans:'r 6 5 12 15 #b04a3a;r 6 9 12 4 #f0e0c0',bread:'c 12 12 7 #c8903a;r 5 12 14 7 #c8903a',apple:'c 12 14 7 #c83a3a;r 11 4 2 5 #5a3a1a',
  scraps:'p 4,18 8,8 20,10 18,19 #8a7a5a;c 10 13 2 #5a6a3a',water:'r 8 7 8 14 #7ab8e0;r 10 3 4 4 #3a6a9a',emptybottle:'r 8 7 8 14 #c8d8e0;r 10 3 4 4 #8a9aa8',can:'r 7 5 10 15 #a8b0b8;r 7 8 10 2 #7a8088',
  scrap:'p 3,18 9,6 14,12 20,5 21,18 #7a7f84',cardboard:'r 4 7 16 12 #b8905a;r 11 7 2 12 #9a7848',sleepingbag:'r 3 9 18 8 #4a5a7a;c 5 13 4 #3a4a6a',tarp:'p 3,18 12,5 21,18 #3a6a8a',
  blanket:'r 4 8 16 10 #8a5a6a;r 4 11 16 2 #6a3a4a',coat:'p 6,4 18,4 21,20 3,20 #4a4f45;r 11 4 2 16 #2a2f25',hoodie:'p 6,6 18,6 20,20 4,20 #5b6470;c 12 6 4 #4b5460',hat:'p 5,16 12,4 19,16 #7a3f52;r 4 15 16 4 #5a2f42',
  socks:'p 7,4 12,4 12,14 18,17 18,20 7,20 #e0e0d8',hygienekit:'r 5 8 14 11 #4a8a8a;r 10 5 4 3 #e8e8e8',medicine:'r 7 6 10 14 #f0f0f0;r 10 10 4 6 #d03030;r 8 12 8 2 #d03030',harmonica:'r 3 9 18 6 #9a9aa8;r 5 11 14 2 #3a3a40',
  phone:'r 7 3 10 18 #2a2a30;r 8 5 8 12 #6a9ad8',backpack:'r 6 6 12 14 #3d4a3a;r 8 12 8 5 #2d3a2a;r 9 3 6 3 #2d3a2a',keepsake:'c 12 12 7 #d8b040;c 12 12 3 #a8801a',
  id:'r 3 6 18 12 #e8e4d8;c 8 11 3 #8a8a8a;r 13 9 6 2 #6a6a6a;r 13 13 6 2 #6a6a6a',idform_done:DOC+';p 9,15 11,18 16,11 14,10 11,15 #3a8a4a'
};
const STAT_ICONS={hunger:'c 12 13 7 #d8a060;r 11 3 2 6 #d8a060',thirst:'p 12,3 18,14 12,21 6,14 #6ab0e0',warmth:'p 12,3 17,13 12,21 7,13 #e08040',energy:'p 13,2 6,13 11,13 9,22 18,10 13,10 #e8d040',
  hygiene:'c 9 14 5 #a8d8e8;c 15 10 4 #c8e8f0',health:'r 10 4 4 16 #d04a4a;r 4 10 16 4 #d04a4a',morale:'c 12 12 8 #e8c860;c 9 10 1.2 #333;c 15 10 1.2 #333;r 8 14 8 1.5 #333'};
function iconSvg(spec,size){
  let s='<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" aria-hidden="true">';
  for(const sh of spec.split(';')){const p=sh.trim().split(' '),col=p[p.length-1];
    if(p[0]==='r')s+='<rect x="'+p[1]+'" y="'+p[2]+'" width="'+p[3]+'" height="'+p[4]+'" rx="1.2" fill="'+col+'"/>';
    else if(p[0]==='c')s+='<circle cx="'+p[1]+'" cy="'+p[2]+'" r="'+p[3]+'" fill="'+col+'"/>';
    else s+='<polygon points="'+p.slice(1,-1).join(' ')+'" fill="'+col+'"/>';}
  const e=document.createElement('span');e.className='ico';e.innerHTML=s+'</svg>';return e;
}
const TYPE_ICONS={food:'c 12 13 8 #d8a060;c 12 13 5 #f0d8a0',drink:'r 8 6 8 15 #6ab0d8;r 9 3 6 4 #3a7aa8;r 8 12 8 3 #f0f0f0',wear:'p 6,5 18,5 21,10 18,12 18,20 6,20 6,12 3,10 #6a7a9a',gear:'r 4 8 16 11 #7a6a4a;r 9 5 6 4 #5a4a2a',
  med:'r 5 7 14 12 #f0f0f0;r 11 9 2 8 #d03030;r 8 12 8 2 #d03030',hygiene:'r 6 9 12 9 #7ac0c0;c 9 7 2 #c8e8f0;c 14 5 1.5 #c8e8f0',use:'r 6 6 12 14 #c8a040;r 9 9 6 2 #7a5a10',collect:'p 12,3 14.5,9 21,9.5 16,14 17.5,21 12,17.5 6.5,21 8,14 3,9.5 9.5,9 #d8b040',misc:'c 12 12 6 #8a8a8a'};
export function itemIcon(id,type,size=22){return iconSvg(ITEM_ICONS[id]||(type==='doc'?DOC:TYPE_ICONS[type]||TYPE_ICONS.misc),size);}
export function statIcon(k,size=14){return iconSvg(STAT_ICONS[k],size);}
const SVC_CAT={shelter:'bed',hostel:'bed',motel:'bed',warming:'bed',soupkitchen:'food',foodbank:'food',fridge:'food',gurdwara:'food',diner:'food',store:'food',gas:'food',clinic:'med',hospital:'med',
  bank:'money',pawn:'money',depot:'money',benefits:'money',jobcenter:'money',laundromat:'wash',restroom:'wash',gym:'wash',busstation:'bus',rail:'bus'};
/** Draw a white pictogram for a service inside its map dot. */
export function drawPicto(x,id,cx,cy){
  const k=SVC_CAT[id]||'info';x.fillStyle='#fff';
  if(k==='bed'){x.fillRect(cx-3.5,cy,7,2);x.fillRect(cx-3.5,cy-2.5,2,2.5);}
  else if(k==='food'){x.fillRect(cx-2.5,cy-3.5,1,7);x.fillRect(cx+1.5,cy-3.5,1.4,7);x.fillRect(cx-3.5,cy-3.5,3,2.5);}
  else if(k==='med'){x.fillRect(cx-1,cy-3.5,2,7);x.fillRect(cx-3.5,cy-1,7,2);}
  else if(k==='money'){x.beginPath();x.arc(cx,cy,3.2,0,7);x.fill();}
  else if(k==='wash'){x.beginPath();x.moveTo(cx,cy-3.8);x.lineTo(cx+3,cy+1);x.arc(cx,cy+1,3,0,Math.PI);x.closePath();x.fill();}
  else if(k==='bus'){x.fillRect(cx-3.5,cy-2.5,7,4.5);x.fillRect(cx-2.5,cy+2,1.5,1.5);x.fillRect(cx+1,cy+2,1.5,1.5);}
  else{x.fillRect(cx-.9,cy-1,1.8,4.5);x.fillRect(cx-.9,cy-3.8,1.8,1.8);}
}
