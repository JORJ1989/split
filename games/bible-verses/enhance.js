// Small conveniences layered on top of the reader: resume, shortcuts, text size, copy link, offline.
const LAST_KEY='bible-verses-last-v1',SIZE_KEY='bible-verses-text-size-v1';
const $=s=>document.querySelector(s);
const safe=(f,d)=>{try{return f();}catch{return d;}};

// Offline support
if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

// Text size
const sizes=[0.9,1,1.15,1.3,1.5];
let sizeIndex=parseInt(safe(()=>localStorage.getItem(SIZE_KEY),'1'),10);if(!(sizeIndex>=0&&sizeIndex<sizes.length))sizeIndex=1;
function applySize(){
  document.documentElement.style.setProperty('--scale',sizes[sizeIndex]);
  const down=$('#text-smaller'),up=$('#text-larger');
  if(down)down.disabled=sizeIndex===0;if(up)up.disabled=sizeIndex===sizes.length-1;
  safe(()=>localStorage.setItem(SIZE_KEY,String(sizeIndex)));
}
applySize();
$('#text-smaller')?.addEventListener('click',()=>{sizeIndex=Math.max(0,sizeIndex-1);applySize();});
$('#text-larger')?.addEventListener('click',()=>{sizeIndex=Math.min(sizes.length-1,sizeIndex+1);applySize();});

// Remember where you stopped, and show it in the tab title
let restored=false;
addEventListener('stillwaters:reading-changed',event=>{
  const {book,chapter}=event.detail||{};
  if(book&&chapter){
    document.title=(book==='Prayer'?'Prayers':book+' '+chapter)+' · Bible Verses';
    if(book!=='Prayer')safe(()=>localStorage.setItem(LAST_KEY,JSON.stringify({book,chapter})));
  }else document.title='Bible Verses';
  if(restored||book)return;restored=true;
  if(new URLSearchParams(location.search).get('book'))return;
  const last=safe(()=>JSON.parse(localStorage.getItem(LAST_KEY)),null);
  const bookSelect=$('#book-select'),chapterSelect=$('#chapter-select');
  if(!last||!bookSelect||![...bookSelect.options].some(o=>o.value===last.book))return;
  bookSelect.value=last.book;bookSelect.dispatchEvent(new Event('change',{bubbles:true}));
  // The reader fills the chapter list on the next frame, so wait for it.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if([...chapterSelect.options].some(o=>o.value===String(last.chapter))){chapterSelect.value=String(last.chapter);chapterSelect.dispatchEvent(new Event('change',{bubbles:true}));}
  }));
});

// Left and right arrows turn chapters
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
  if(event.target.closest?.('input,textarea,select,summary,[contenteditable="true"]')||document.querySelector('dialog[open]')||!$('#tool-sidebar')?.hidden)return;
  const want=event.key==='ArrowLeft'?'Previous':'Next';
  const button=[...document.querySelectorAll('.chapter-heading .chapter-nav')].find(b=>b.getAttribute('aria-label')?.startsWith(want)&&!b.disabled);
  if(button){event.preventDefault();button.click();}
});

// Copy a link to the open verse
$('#copy-verse-link')?.addEventListener('click',async event=>{
  const button=event.currentTarget,match=($('#dialog-reference')?.textContent||'').match(/^(.+) (\d+):(\d+)$/);
  if(!match)return;
  const url=new URL(location.href);url.search='';url.hash='';
  url.searchParams.set('book',match[1]);url.searchParams.set('chapter',match[2]);url.searchParams.set('verse',match[3]);
  const label=button.textContent;
  try{await navigator.clipboard.writeText(url.href);button.textContent='Link copied';}
  catch{button.textContent='Copy failed';}
  setTimeout(()=>{button.textContent=label;},1800);
});

// ---- Polish pass 2 ----
const toastEl=document.createElement('div');toastEl.className='toast-live';toastEl.setAttribute('role','status');toastEl.setAttribute('aria-live','polite');
document.addEventListener('DOMContentLoaded',()=>document.body.append(toastEl));
if(document.body)document.body.append(toastEl);
let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2200);}

// Offline / online notice
addEventListener('offline',()=>toast('You are offline. Saved pages still work.'));
addEventListener('online',()=>toast('Back online.'));

// "/" focuses book search (not while typing)
addEventListener('keydown',event=>{
  const t=event.target,typing=t&&(t.matches?.('input,textarea,select,[contenteditable=true]'));
  if(event.key==='/'&&!typing&&!event.ctrlKey&&!event.metaKey&&!event.altKey){const search=$('#book-search');if(search){event.preventDefault();search.focus();search.select();}}
});

// Verse panel: arrow keys, swipe, share, remembered scroll speed
const verseDialog=$('#verse-dialog');
if(verseDialog){
  let sx=0,sy=0;
  verseDialog.addEventListener('touchstart',event=>{if(event.target.closest('textarea,input,button,.verse-scroll-reader'))return;sx=event.touches[0].clientX;sy=event.touches[0].clientY;},{passive:true});
  verseDialog.addEventListener('touchend',event=>{
    if(!sx)return;const dx=event.changedTouches[0].clientX-sx,dy=event.changedTouches[0].clientY-sy;sx=0;
    if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8){(dx<0?$('#next-verse'):$('#previous-verse'))?.click();}
  },{passive:true});
  if(navigator.share){
    const anchor=$('#copy-verse-link');
    if(anchor){
      const share=document.createElement('button');share.type='button';share.id='share-verse';share.className='share-verse';share.textContent='Share';
      anchor.after(share);
      share.addEventListener('click',()=>{
        const ref=$('#dialog-reference')?.textContent||'',text=$('#dialog-kjv')?.textContent||'';
        const url=new URL(location.href);const m=ref.match(/^(.*) (\d+):(\d+)$/);
        if(m){url.search='';url.searchParams.set('book',m[1]);url.searchParams.set('chapter',m[2]);url.searchParams.set('verse',m[3]);}
        navigator.share({title:ref,text:ref+'\n'+text,url:url.toString()}).catch(()=>{});
      });
    }
  }
  const speed=$('#scroll-speed'),SPEED_KEY='bible-verses-scroll-speed-v1';
  if(speed){
    const saved=safe(()=>localStorage.getItem(SPEED_KEY));if(saved&&saved>=speed.min&&saved<=speed.max){speed.value=saved;speed.dispatchEvent(new Event('input',{bubbles:true}));}
    speed.addEventListener('change',()=>safe(()=>localStorage.setItem(SPEED_KEY,speed.value)));
  }
}

// Copy confirmations also appear as a toast
document.addEventListener('click',event=>{
  const b=event.target.closest?.('#copy-active-verse,#copy-verse-link,#copy-selection');
  if(b)setTimeout(()=>toast(b.id==='copy-verse-link'?'Link copied':'Copied'),150);
});

// Deep link: scroll to and flash the requested verse
addEventListener('stillwaters:reading-changed',()=>{
  const params=new URLSearchParams(location.search),v=params.get('verse');
  if(!v||enhanceFlashed)return;
  requestAnimationFrame(()=>{
    const row=document.querySelector('.verse-row[data-verse="'+CSS.escape(v)+'"]');
    if(row){enhanceFlashed=true;row.scrollIntoView({block:'center',behavior:'smooth'});row.classList.add('verse-flash');}
  });
});
var enhanceFlashed=false;

// Devotional page: tab title follows the reflection, new reflection returns to top, print button
{
  const title=document.querySelector('#theme-title'),devo=document.querySelector('#devotional');
  if(title&&devo){
    const sync=()=>{const t=title.textContent.trim();document.title=t?t+' · Devotional · Bible Verses':'Devotional · Bible Verses';};
    new MutationObserver(sync).observe(title,{childList:true,characterData:true,subtree:true});sync();
    document.querySelector('#random-devotional')?.addEventListener('click',()=>setTimeout(()=>scrollTo({top:0,behavior:'smooth'}),400));
    const bar=document.querySelector('#devotional-downloads');
    if(bar){
      const print=document.createElement('button');print.type='button';print.textContent='Print';
      print.addEventListener('click',()=>print.ownerDocument.defaultView.print());
      bar.querySelector('#download-devotional-zip')?.after(print);
    }
  }
}

// ---- Polish pass 3 ----
// Menus: arrow keys, Home/End, Escape closes only the menu
function menuKeys(toggleSel,menuSel){
  const toggle=$(toggleSel),menu=$(menuSel);if(!toggle||!menu)return;
  const items=()=>[...menu.querySelectorAll('button:not(:disabled),[role^=menuitem]:not(:disabled)')].filter(e=>e.offsetParent!==null);
  toggle.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'){event.preventDefault();if(menu.hidden)toggle.click();setTimeout(()=>items()[0]?.focus(),60);}
  });
  menu.addEventListener('keydown',event=>{
    const list=items(),i=list.indexOf(document.activeElement);if(!list.length)return;
    let next=-1;
    if(event.key==='ArrowDown')next=(i+1)%list.length;else if(event.key==='ArrowUp')next=(i-1+list.length)%list.length;
    else if(event.key==='Home')next=0;else if(event.key==='End')next=list.length-1;
    if(next>=0){event.preventDefault();list[next].focus();}
  });
}
menuKeys('#open-prayers','#prayer-menu');
menuKeys('#backup-menu-toggle','#backup-menu');
addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  for(const [t,m] of [['#open-prayers','#prayer-menu'],['#backup-menu-toggle','#backup-menu']]){
    const menu=$(m),toggle=$(t);
    if(menu&&!menu.hidden&&toggle){event.stopImmediatePropagation();toggle.click();toggle.focus();return;}
  }
},true);

// Give focus back to something sensible when a dialog closes
let lastTrigger=null;
document.addEventListener('click',event=>{const b=event.target.closest?.('button,a');if(b)lastTrigger=b;},true);
document.addEventListener('close',event=>{
  if(!event.target.matches?.('dialog'))return;
  setTimeout(()=>{
    const active=document.activeElement;if(active&&active!==document.body)return;
    const vis=e=>e&&e.isConnected&&e.offsetParent!==null;
    (vis(lastTrigger)?lastTrigger:$('#tool-sidebar-toggle')||$('#book-select'))?.focus();
  },120);
},true);

// "?" opens the guide
addEventListener('keydown',event=>{
  const typing=event.target.matches?.('input,textarea,select,[contenteditable=true]');
  if(event.key==='?'&&!typing&&!event.ctrlKey&&!event.metaKey){$('#open-help-tour')?.click();}
});

// Back-to-top button on long chapters
if($('.reading')){
  const top=document.createElement('button');top.type='button';top.className='back-to-top';top.setAttribute('aria-label','Back to top');top.textContent='↑';top.hidden=true;
  document.addEventListener('DOMContentLoaded',()=>document.body.append(top));if(document.body)document.body.append(top);
  top.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
  let ticking=false;
  addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{top.hidden=scrollY<1400;ticking=false;});},{passive:true});
}
