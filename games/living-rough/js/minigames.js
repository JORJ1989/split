/** Small games played inside some actions. Each calls done(score 0..1). Escape or the last button skips with an average result. */
function mkM(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}

export function runMini(ui,o,done){
  const g=ui.g,rnd=()=>g.sim.rng.next();let over=false;
  const finish=sc=>{if(over)return;over=true;ui.miniKey=null;ui.miniTick=null;ui.miniDone=null;done(Math.max(0,Math.min(1,sc)));};
  ui.miniKey=null;ui.miniTick=null;ui.miniDone=finish;
  const timer=()=>{const b=mkM('div','bar mbar'),i=mkM('i');b.appendChild(i);return {b,set:f=>{i.style.width=(Math.max(0,f)*100)+'%';}};};

  if(o.id==='tins'){   // sort the delivery onto the right shelves
    const C=['Tins','Fresh','Bread and dry goods'],IT=[['Baked beans',0],['Tomato soup',0],['Tuna',0],['Chickpeas',0],['Apples',1],['Carrots',1],['Onions',1],['Potatoes',1],['Pasta',2],['Rice',2],['Sliced loaf',2],['Porridge oats',2]];
    for(let i=IT.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[IT[i],IT[j]]=[IT[j],IT[i]];}
    let i=0,right=0,left=30;const T=timer();
    const draw=msg=>{
      if(i>=IT.length){finish(right/IT.length);return;}
      const opts=C.map((c,k)=>({label:c,run:()=>{const ok=IT[i][1]===k;if(ok)right++;g.audio.tone(ok?660:160,.1,.05);i++;draw(ok?'Right.':'That one went on the wrong shelf.');}}));
      opts.push({label:'Leave the sorting to the others',run:()=>finish(.5)});
      ui.show('mini','Sorting the delivery','Crate '+(i+1)+' of '+IT.length+' · '+right+' right so far',[mkM('p','dim',msg||'Which shelf does it go on?'),mkM('p','big mitem',IT[i][0]),T.b,ui.opts(opts)]);
    };
    ui.miniTick=dt=>{left-=dt;T.set(left/30);if(left<=0)finish(right/IT.length);};draw();
  }
  else if(o.id==='cards'){   // twenty-one against Stan, best of three, for matchsticks
    let round=0,wins=0,me,stan;
    const val=h=>{let t=0,a=0;for(const c of h){t+=c>10?10:c===1?11:c;if(c===1)a++;}while(t>21&&a>0){t-=10;a--;}return t;},card=()=>1+Math.floor(rnd()*13),nm=c=>({1:'A',11:'J',12:'Q',13:'K'}[c]||String(c)),show=h=>h.map(nm).join('  ');
    const view=res=>{
      const n=[mkM('p','dim','Twenty-one, best of three. Nobody plays for money here: Stan keeps score in matchsticks.'),mkM('p','big','You:  '+show(me)+'   ('+val(me)+')'),mkM('p','big','Stan:  '+(res?show(stan)+'   ('+val(stan)+')':nm(stan[0])+'  ▮'))];
      if(res){n.push(mkM('p','',res));n.push(ui.opts([{label:round>=3?'Finish':'Next hand',run:()=>{if(round>=3)finish(wins/3);else deal();}}]));}
      else n.push(ui.opts([{label:'Take another card',run:()=>{me.push(card());if(val(me)>21)end();else view();}},{label:'Stick',run:()=>end()},{label:'Leave the table',run:()=>finish(.5)}]));
      ui.show('mini','Cards with Stan','Hand '+Math.min(3,round+(res?0:1))+' of 3 · hands won: '+wins,n);
    };
    const end=()=>{const m=val(me);if(m<=21)while(val(stan)<17)stan.push(card());const s=val(stan);round++;let r;
      if(m>21)r='Bust. Stan sweeps up the matchsticks.';else if(s>21||m>s){wins++;r='Yours. "Beginner\'s luck," says Stan, who says it every time.';}
      else if(m===s){wins+=.5;r='Level. Stan calls it a draw.';}else r='Stan\'s hand. He is gracious about it, mostly.';view(r);};
    const deal=()=>{me=[card(),card()];stan=[card(),card()];view();};deal();
  }
  else{   // scrub the stuck-on bits off five trays
    const N=5,cv=mkM('canvas','buskc');cv.width=420;cv.height=220;let tray=0,spots=[],left=30;const T=timer();
    const fresh=()=>{spots=[];for(let i=0;i<5;i++)spots.push({x:60+rnd()*300,y:50+rnd()*120,r:2});};
    const hit=s=>{s.r--;g.audio.tone(500+rnd()*200,.05,.04);if(spots.every(q=>q.r<=0)){tray++;if(tray>=N)finish(1);else fresh();}};
    cv.onmousedown=e=>{const R=cv.getBoundingClientRect(),x=(e.clientX-R.left)*cv.width/R.width,y=(e.clientY-R.top)*cv.height/R.height;let b=null,bd=36*36;for(const s of spots){if(s.r<=0)continue;const d=(s.x-x)**2+(s.y-y)**2;if(d<bd){bd=d;b=s;}}if(b)hit(b);};
    ui.miniKey=code=>{if(code!=='Space')return false;const s=spots.find(q=>q.r>0);if(s)hit(s);return true;};
    ui.miniTick=dt=>{left-=dt;T.set(left/30);if(left<=0){finish(tray/N);return;}
      const x=cv.getContext('2d');x.fillStyle='#3a5a6a';x.fillRect(0,0,420,220);x.fillStyle='#c8ccd0';x.fillRect(30,25,360,170);x.strokeStyle='#8a9096';x.lineWidth=6;x.strokeRect(30,25,360,170);
      for(const s of spots){if(s.r<=0)continue;x.fillStyle=s.r>1?'rgba(110,70,30,.9)':'rgba(140,100,60,.5)';x.beginPath();x.arc(s.x,s.y,s.r>1?20:14,0,7);x.fill();}
      x.fillStyle='#fff';x.font='14px system-ui,sans-serif';x.fillText('Tray '+(tray+1)+' of '+N,34,18);};
    fresh();ui.show('mini','Washing up','Click the stuck-on bits, or press Space.',[cv,T.b,ui.opts([{label:'Leave it to the others',run:()=>finish(.5)}])]);
  }
}
