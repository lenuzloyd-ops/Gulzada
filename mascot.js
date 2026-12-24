/* Mähir AI — local, touch-friendly roaming mascot. No remote dependencies. */
(() => {
  'use strict';
  const mascot = document.getElementById('mascot');
  const robot = document.getElementById('assistant-fab');
  const speech = document.getElementById('mascot-speech');
  const caption = document.getElementById('mascot-text');
  const chat = document.getElementById('assistant');
  const translateTitle = document.getElementById('mascot-translate-title');
  if (!mascot || !robot || !speech || !caption || !chat) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const copy = {
    tk: {
      hello:'Salam! Men Mähir AI. Geliň, bilelikde söwda edeliň!',
      market:[
        'Harydyň adyny gözleg meýdanyna ýazyň. Men size tapmaga kömek edeýin!',
        'Kategoriýany saýlap, diňe özüňize gerek harytlary görüň.',
        'Arzan bahaly harytlary görmek üçin «Ilki arzan» tertibini saýlaň.',
        'Harydyň üstüne basyň: bahasyny, suratyny we aýratynlyklaryny görüň.',
        'Halaýan harydyňyzy sebede goşup, «Sebedim» bölüminde barlaň.',
        'Soragyňyz barmy? Meniň üstüme basyň, bilelikde çözeliň!'
      ],
      protest:['Waý! Beýtme, meni beýle süýşürme! 😅','Haýaljak, başym aýlanýar!','Eý-waý, men özüm hem gezip bilýärin ahyry!'],
      released:'Uf, sag bol! Indi şu ýerden kömek edeýin. 😊',
      chat:'Salam! Näme etmek isleýärsiňiz? Men kömek etmäge taýýar.',
      translate:'Çalt terjime', more:'Soragyňyz bar bolsa, meniň üstüme basyň.'
    },
    en: {
      hello:'Hi! I’m Mähir AI. Let’s shop together!',
      market:['Type a product name in the search box. I’ll help you find it!','Choose a category to see only the products you need.','Choose the lowest-price sort to compare affordable items.','Tap a product to see its price, photo and details.','Add an item to your cart, then tap Cart to review it.','Got a question? Tap me and let’s figure it out!'],
      protest:['Hey! Don’t drag me like that! 😅','Slow down, I’m getting dizzy!','Whoa! I can move by myself, you know!'],
      released:'Phew, thanks! I’ll help from here. 😊',
      chat:'Hi! What would you like to do? I’m ready to help.',
      translate:'Quick translation', more:'Tap me if you have a question.'
    },
    ru: {
      hello:'Привет! Я Mähir AI. Давай выбирать покупки вместе!',
      market:['Введите название товара в строку поиска. Я помогу найти его!','Выберите категорию, чтобы увидеть нужные товары.','Сортируйте по возрастанию цены, чтобы сравнить доступные товары.','Нажмите на товар, чтобы узнать цену и характеристики.','Добавьте товар в корзину, затем откройте её для проверки.','Есть вопрос? Нажмите на меня, и разберёмся вместе!'],
      protest:['Ой! Не тащи меня так! 😅','Помедленнее, у меня кружится голова!','Эй! Я ведь и сам умею передвигаться!'],
      released:'Фух, спасибо! Буду помогать отсюда. 😊',
      chat:'Привет! Что вы хотите сделать? Я готов помочь.',
      translate:'Быстрый перевод', more:'Если есть вопрос, нажмите на меня.'
    }
  };
  const state = {page:'', index:0, roam:0, protest:0, positioned:false, drag:null, holdUntil:0, suppressClickUntil:0, lastInteraction:0, hideTimer:0, lastChatContext:'', x:0,y:0};
  const lang = () => copy[currentLang] || copy.tk;
  const clamp = (v, min, max) => Math.min(Math.max(v,min),Math.max(min,max));
  const visible = () => !mascot.classList.contains('hidden') && !document.getElementById('app').classList.contains('hidden');
  const isChatOpen = () => !chat.classList.contains('hidden');
  function bounds(){
    const vv=window.visualViewport;
    const vw=vv ? vv.width : window.innerWidth, vh=vv ? vv.height : window.innerHeight;
    const vx=vv ? vv.offsetLeft : 0, vy=vv ? vv.offsetTop : 0;
    const w=mascot.offsetWidth||73,h=mascot.offsetHeight||87;
    const side=document.querySelector('.sidebar'), top=document.querySelector('.topbar'), bottom=document.querySelector('.bottom-nav');
    const sideRect=side?.getBoundingClientRect(), topRect=top?.getBoundingClientRect(), bottomRect=bottom?.getBoundingClientRect();
    const desktop=window.innerWidth>700;
    const left=Math.max(vx+8, desktop && sideRect ? sideRect.right+8 : vx+8);
    const right=Math.max(left,vx+vw-w-8);
    const low=Math.max(vy+8,topRect && topRect.height ? topRect.bottom+8 : vy+8);
    const floor=bottomRect && bottomRect.height ? Math.min(vy+vh,bottomRect.top) : vy+vh;
    const high=Math.max(vy+8,floor-h-8);
    const topLimit=Math.min(low,high);
    return {left,right,top:topLimit,bottom:high,w,h,vx,vy,vw,vh,floor};
  }
  function alignSpeech(x,y){
    const b=bounds();
    const leftSpace=x-b.left-9, rightSpace=b.vx+b.vw-8-(x+b.w)-9;
    const right=rightSpace>leftSpace;
    mascot.classList.toggle('speech-right',right);
    const room=right?rightSpace:leftSpace;
    // Keep caption inside the viewport, including narrow phones.
    const desired=Math.max(116,Math.min(205,b.vw*.45));
    speech.style.width=Math.max(95,Math.min(desired,room))+'px';
    const captionHeight=speech.offsetHeight||65;
    const maxY=b.floor-captionHeight-7;
    speech.style.top=clamp(2, b.vy+5-y,Math.max(b.vy+5-y,maxY-y))+'px';
  }
  function move(x,y,instant=false){
    const b=bounds();
    x=clamp(x,b.left,b.right); y=clamp(y,b.top,b.bottom);
    if(instant)mascot.classList.add('mascot-instant');
    else mascot.classList.remove('mascot-instant');
    mascot.style.left=x+'px';mascot.style.top=y+'px';
    state.x=x;state.y=y;state.positioned=true;
    alignSpeech(x,y);
    if(instant){void mascot.offsetWidth;mascot.classList.remove('mascot-instant');}
  }
  function hideSpeech(){clearTimeout(state.hideTimer);speech.classList.add('hidden');}
  function say(text, duration=7500){
    if(!visible()||isChatOpen())return;
    caption.textContent=text;
    speech.classList.remove('hidden');
    alignSpeech(state.x,state.y);
    clearTimeout(state.hideTimer);
    if(duration>0)state.hideTimer=setTimeout(hideSpeech,duration);
  }
  function getTips(){
    if(state.page==='market')return lang().market;
    if(!state.page)return [lang().more];
    const g=guideText(state.page);
    const sentences=g[1].match(/[^.!?]+[.!?]?/g)||[g[1]];
    return [...sentences.map(s=>s.trim()).filter(Boolean),lang().more];
  }
  function nextTip(){
    const tips=getTips();
    say(tips[state.index++ % tips.length],7500);
  }
  function blocked(){
    const active=document.activeElement;
    return !visible() || isChatOpen() || !!document.querySelector('.modal-backdrop,.sidebar.open') ||
      !!(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) ||
      document.hidden || Date.now()-state.lastInteraction<1800 || Date.now()<state.holdUntil || !!state.drag;
  }
  function roam(){
    if(blocked()||!state.page)return;
    if(!reduced.matches){
      const b=bounds();
      // Alternate sides of the actual content area, never over the menu or bottom bar.
      const waypoints=[[.92,.68],[.06,.40],[.89,.12],[.10,.88],[.94,.39],[.08,.12]];
      const [rx,ry]=waypoints[state.roam++%waypoints.length];
      move(b.left+(b.right-b.left)*rx,b.top+(b.bottom-b.top)*ry);
    }
    nextTip();
  }
  function refreshViewport(){
    const vv=window.visualViewport;
    const h=vv?.height||window.innerHeight;
    const inset=vv ? Math.max(0,window.innerHeight-vv.height-vv.offsetTop) : 0;
    document.documentElement.style.setProperty('--mascot-vh',h+'px');
    document.documentElement.style.setProperty('--mascot-inset',inset+'px');
    if(visible()&&state.positioned&&!state.drag)move(state.x,state.y,true);
  }
  function chatChanged(){
    const open=isChatOpen();
    robot.setAttribute('aria-expanded',String(open));
    if(open){
      hideSpeech();
      const b=bounds();
      // Put the compact chat on the opposite side when possible.
      if(window.innerWidth>700 && state.x > (b.left+b.right)/2){
        chat.style.left=(b.left+8)+'px';chat.style.right='auto';
      }else{chat.style.left='auto';chat.style.right='12px';}
      state.holdUntil=Date.now()+5000;
    }else if(visible()){
      state.holdUntil=Date.now()+2500;
      nextTip();
    }
  }
  function openChat(){
    if(!isChatOpen()){
      const context=state.page+':'+currentLang;
      if(state.lastChatContext!==context){
        const g=guideText(state.page||page);
        addChat(g[1],'bot');addGuideActions(state.page||page);
        state.lastChatContext=context;
      }
      openAssistant();
    }else{
      chat.classList.add('hidden');
      chatChanged();
    }
  }
  function startDrag(e){
    if(!e.isPrimary || (e.pointerType==='mouse' && e.button!==0))return;
    const rect=mascot.getBoundingClientRect();
    state.drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:rect.left,y:rect.top,moved:false,lastProtest:0};
    move(rect.left,rect.top,true);state.holdUntil=Date.now()+8000;
    robot.setPointerCapture?.(e.pointerId);
  }
  function dragMove(e){
    const d=state.drag;if(!d||d.id!==e.pointerId)return;
    const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
    if(!d.moved&&Math.hypot(dx,dy)<6)return;
    if(!d.moved){
      d.moved=true;mascot.classList.add('mascot-dragging');
      if(isChatOpen()){chat.classList.add('hidden');robot.setAttribute('aria-expanded','false');}
    }
    move(d.x+dx,d.y+dy,true);
    if(Date.now()-d.lastProtest>1800){
      say(lang().protest[state.protest++%lang().protest.length],0);d.lastProtest=Date.now();
    }
  }
  function endDrag(e){
    const d=state.drag;if(!d||d.id!==e.pointerId)return;
    state.drag=null;mascot.classList.remove('mascot-dragging');
    if(robot.hasPointerCapture?.(e.pointerId))robot.releasePointerCapture(e.pointerId);
    if(d.moved){
      state.suppressClickUntil=Date.now()+650;
      state.holdUntil=Date.now()+8000;
      say(lang().released,4200);
    }
  }
  robot.addEventListener('pointerdown',startDrag);
  robot.addEventListener('pointermove',dragMove);
  robot.addEventListener('pointerup',endDrag);
  robot.addEventListener('pointercancel',endDrag);
  robot.addEventListener('lostpointercapture',endDrag);
  robot.addEventListener('dragstart',e=>e.preventDefault());
  robot.addEventListener('click',e=>{
    if(Date.now()<state.suppressClickUntil){e.preventDefault();return;}
    openChat();
  });
  document.addEventListener('scroll',()=>{state.lastInteraction=Date.now();},{capture:true,passive:true});
  document.addEventListener('pointerdown',e=>{if(!mascot.contains(e.target))state.lastInteraction=Date.now();},{passive:true});
  window.addEventListener('resize',refreshViewport);
  window.visualViewport?.addEventListener('resize',refreshViewport);
  window.visualViewport?.addEventListener('scroll',refreshViewport);
  // Handle all existing paths which close the window (back key, Escape, support link).
  new MutationObserver(()=>{if(robot.getAttribute('aria-expanded')!==String(isChatOpen()))chatChanged();}).observe(chat,{attributes:true,attributeFilter:['class']});
  window.mascotChatChanged=chatChanged;
  window.mascotPage=k=>{
    if(!visible())return;
    const first=!state.page;
    state.page=k;state.index=0;
    if(isChatOpen())chat.classList.add('hidden');
    const b=bounds();
    if(first || !state.positioned)move(b.right,b.top+Math.min(60,(b.bottom-b.top)*.15),true);
    else move(state.x,state.y,true);
    mascot.classList.add('mascot-ready');
    state.holdUntil=Date.now()+3800;
    if(first)say(lang().hello,4200);else nextTip();
  };
  window.mascotLanguageChanged=()=>{
    if(translateTitle)translateTitle.textContent=lang().translate;
    const firstBubble=document.querySelector('#chat-messages .bubble.bot');
    if(firstBubble)firstBubble.textContent=lang().chat;
    state.index=0;
    if(visible()&&state.page)nextTip();
  };
  window.mascotLanguageChanged();
  refreshViewport();
  setInterval(roam,9000);
})();
