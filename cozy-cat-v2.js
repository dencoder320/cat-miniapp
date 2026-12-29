/* Cozy Cat v2: authored idle direction + reliable daily quest tracking. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cat = $('catWrap');
  const root = document.querySelector('.scene');
  if (!cat || !root) return;

  const style = document.createElement('style');
  style.textContent = `
    #questHud,#questPanel,#winterCountdown{display:none!important}
    #cozyQuestBtn{position:absolute;z-index:12;right:10px;top:max(12px,env(safe-area-inset-top));display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid #f6d58a;border-radius:999px;background:linear-gradient(145deg,#54304fef,#251c40f5);color:#fff7e8;font:600 12px/1.2 system-ui,sans-serif;box-shadow:0 5px 18px #09061188;cursor:pointer}
    #cozyQuestBtn .cq-dot{width:8px;height:8px;border-radius:50%;background:#ffcf72;box-shadow:0 0 9px #ffcf72}
    #cozyQuestBtn strong{font-variant-numeric:tabular-nums;color:#ffe29a}
    #cozyQuestOverlay{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:18px;background:#100b1beF;backdrop-filter:blur(8px);font-family:system-ui,sans-serif}
    #cozyQuestOverlay[hidden]{display:none}
    .cq-card{width:min(100%,430px);max-height:min(86svh,720px);overflow:auto;padding:20px;border:1px solid #b98caa;border-radius:22px;background:radial-gradient(circle at 90% 0,#805071 0,transparent 42%),linear-gradient(155deg,#382440,#1d1933 72%);color:#fff7f2;box-shadow:0 24px 80px #0009}
    .cq-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.cq-kicker{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#f5c9db}.cq-title{margin:4px 0 3px;font:700 23px/1.15 system-ui,sans-serif}.cq-desc{margin:0;color:#d9c6d9;font-size:12px;line-height:1.5}
    .cq-close{flex:none;width:34px;height:34px;border:1px solid #ffffff38;border-radius:50%;background:#ffffff12;color:white;font-size:20px}
    .cq-stats{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:17px 0}
    .cq-stat{padding:11px 12px;border:1px solid #ffffff1b;border-radius:13px;background:#ffffff0b}.cq-stat b{display:block;font-size:19px;color:#ffe29a}.cq-stat span{font-size:11px;color:#d8c6dd}
    .cq-list{display:grid;gap:9px}.cq-task{display:grid;grid-template-columns:38px 1fr auto;align-items:center;gap:10px;padding:11px;border:1px solid #ffffff20;border-radius:14px;background:#ffffff0a}.cq-task.done{border-color:#8ecfa7;background:#2f795122}
    .cq-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:#ffffff12;font-size:19px}.cq-task strong{display:block;font-size:13px}.cq-task small{display:block;margin-top:2px;color:#cdbbd2;font-size:10px;line-height:1.35}.cq-count{font-size:11px;font-weight:700;color:#ffe29a;white-space:nowrap}
    .cq-track{height:5px;margin-top:8px;overflow:hidden;border-radius:9px;background:#ffffff1a}.cq-track i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#f3a5c7,#ffdf94);transition:width .25s}
    .cq-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:15px}.cq-reward{font-size:11px;color:#e8d8e9;line-height:1.4}.cq-claim{flex:none;padding:11px 14px;border:1px solid #ffe4a0;border-radius:12px;background:linear-gradient(180deg,#e6a84e,#a85c3d);color:#29192a;font-weight:800}.cq-claim:disabled{opacity:.42;filter:grayscale(.7)}
    .cq-reset{margin:12px 0 0;color:#aa98b5;font-size:10px;text-align:center}
    @media(max-width:380px){.cq-card{padding:16px}.cq-title{font-size:21px}.cq-task{grid-template-columns:34px 1fr auto;gap:8px;padding:9px}.cq-icon{width:32px;height:32px}}
  `;
  document.head.appendChild(style);

  const button = document.createElement('button');
  button.id = 'cozyQuestBtn';
  button.type = 'button';
  button.innerHTML = '<span class="cq-dot"></span><span>Задания</span><strong id="cqBadge">0/4</strong>';
  root.appendChild(button);

  const overlay = document.createElement('div');
  overlay.id = 'cozyQuestOverlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="cq-card" role="dialog" aria-modal="true" aria-labelledby="cqTitle">
      <div class="cq-head"><div><div class="cq-kicker">Маленькие ежедневные ритуалы</div><h2 class="cq-title" id="cqTitle">Забота о котике ✨</h2><p class="cq-desc">Небольшие дела, от которых его день становится теплее.</p></div><button class="cq-close" type="button" aria-label="Закрыть">×</button></div>
      <div class="cq-stats"><div class="cq-stat"><b id="cqStreak">0 🔥</b><span>дней заботы подряд</span></div><div class="cq-stat"><b id="cqSnow">0 ❄️</b><span>снежинок накоплено</span></div></div>
      <div class="cq-list" id="cqList"></div>
      <div class="cq-footer"><div class="cq-reward" id="cqReward">Выполни все задания и забери подарок дня.</div><button class="cq-claim" id="cqClaim" type="button" disabled>Забрать 20 ❄️</button></div>
      <p class="cq-reset">Задания обновляются каждый день. Прогресс хранится на этом устройстве.</p>
    </section>`;
  document.body.appendChild(overlay);

  const dayKey = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const read = (key, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' ? v : fallback; }
    catch (_) { return fallback; }
  };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const today = dayKey();
  const defs = [
    {id:'visit',icon:'🏡',name:'Заглянуть домой',desc:'Открой комнату и проведи минутку рядом.',goal:1},
    {id:'pet',icon:'🐾',name:'Пять нежных поглаживаний',desc:'Погладь котика — он ответит мурлыканьем.',goal:5},
    {id:'play',icon:'🧶',name:'Поиграть с клубком',desc:'Запусти игру с любимой игрушкой.',goal:1},
    {id:'care',icon:'🪶',name:'Устроить маленькое приключение',desc:'Позови котика к рыбке, бабочке, коробке или окошку.',goal:1}
  ];
  let progress = read('cozyQuestV2', null);
  if (!progress || progress.date !== today) progress = {date:today,visit:0,pet:0,play:0,care:0,claimed:false};
  defs.forEach(d => { if (!Number.isFinite(progress[d.id])) progress[d.id]=0; });
  let streak = read('cozyQuestV2Streak', {last:'',count:0});
  let panelOpen = false;
  let suppressClickUntil = 0;
  let pointerStart = null, pointerTravel = 0;

  const done = d => progress[d.id] >= d.goal;
  const allDone = () => defs.every(done);
  const snow = () => Number(localStorage.getItem('winterSnowflakes') || 0) || 0;
  const save = () => write('cozyQuestV2', progress);
  const bump = (id, amount=1) => {
    const d = defs.find(x => x.id===id);
    if (!d || progress.claimed) return;
    progress[id] = Math.min(d.goal, progress[id]+amount);
    save(); render();
  };
  const markVisit = () => {
    if (progress.visit) return;
    progress.visit=1;
    if (streak.last !== today) {
      const prev = new Date(); prev.setDate(prev.getDate()-1);
      const prevKey = [prev.getFullYear(),String(prev.getMonth()+1).padStart(2,'0'),String(prev.getDate()).padStart(2,'0')].join('-');
      streak.count = streak.last===prevKey ? streak.count+1 : 1;
      streak.last=today; write('cozyQuestV2Streak',streak);
    }
    save(); render();
  };
  const render = () => {
    const count=defs.filter(done).length;
    const badge=$('cqBadge'); if(badge)badge.textContent=count+'/4';
    const list=$('cqList'); if(!list)return;
    $('cqStreak').textContent=(streak.count||0)+' 🔥';
    $('cqSnow').textContent=snow()+' ❄️';
    list.innerHTML='';
    defs.forEach(d=>{
      const n=Math.min(d.goal,progress[d.id]);
      const row=document.createElement('div'); row.className='cq-task'+(done(d)?' done':'');
      const icon=document.createElement('span'); icon.className='cq-icon'; icon.textContent=d.icon;
      const body=document.createElement('div');
      const name=document.createElement('strong'); name.textContent=d.name;
      const desc=document.createElement('small'); desc.textContent=d.desc;
      const track=document.createElement('div'); track.className='cq-track';
      const fill=document.createElement('i'); fill.style.width=(n/d.goal*100)+'%'; track.appendChild(fill);
      body.append(name,desc,track);
      const counter=document.createElement('span'); counter.className='cq-count'; counter.textContent=n+'/'+d.goal+(done(d)?' ✓':'');
      row.append(icon,body,counter); list.appendChild(row);
    });
    const claim=$('cqClaim'); claim.disabled=!allDone()||progress.claimed;
    claim.textContent=progress.claimed?'Подарок получен ✓':'Забрать 20 ❄️';
    $('cqReward').textContent=progress.claimed?'Котик счастлив! Завтра его ждут новые маленькие дела.':allDone()?'Все дела сделаны — подарок уже ждёт!':'За полный комплект заданий — 20 снежинок.';
  };
  const open = () => { panelOpen=true; overlay.hidden=false; render(); overlay.querySelector('.cq-close').focus(); };
  const close = () => { panelOpen=false; overlay.hidden=true; button.focus(); };
  button.addEventListener('click',open);
  overlay.querySelector('.cq-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panelOpen)close()});
  $('cqClaim').addEventListener('click',()=>{
    if(!allDone()||progress.claimed)return;
    progress.claimed=true;
    try{localStorage.setItem('winterSnowflakes',String(snow()+20));}catch(_){}
    save();render();
  });

  const visitPoll=setInterval(()=>{
    if(typeof stage!=='undefined'&&stage===1){markVisit();clearInterval(visitPoll);}
  },350);
  cat.addEventListener('pointerdown',e=>{pointerStart=[e.clientX,e.clientY];pointerTravel=0;},{passive:true});
  cat.addEventListener('pointermove',e=>{if(pointerStart)pointerTravel+=Math.hypot(e.clientX-pointerStart[0],e.clientY-pointerStart[1]);},{passive:true});
  cat.addEventListener('pointerup',()=>{
    if(pointerStart&&pointerTravel>22)suppressClickUntil=performance.now()+500;
    pointerStart=null;
  },{passive:true});
  cat.addEventListener('pointercancel',()=>{pointerStart=null;},{passive:true});
  cat.addEventListener('click',()=>{
    if(typeof stage!=='undefined'&&stage===1&&performance.now()>suppressClickUntil)bump('pet');
  });
  const yarn=$('yarn');
  yarn?.addEventListener('pointerup',()=>{if(typeof stage!=='undefined'&&stage===1)bump('play');},{passive:true});
  $('tools')?.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.a;
    if(typeof stage!=='undefined'&&stage===1&&['fish','milk','fly','box','bed','window'].includes(action))bump('care');
  });
  save(); render();

  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let nextBeat=performance.now()+6500+Math.random()*2500;
  let resetLookAt=0;
  setInterval(()=>{
    if(reduced.matches||document.hidden||typeof stage==='undefined'||stage!==1)return;
    const now=performance.now();
    if(now<nextBeat)return;
    nextBeat=now+7500+Math.random()*6500;
    if(now-lastInteraction<4200||now-lastInteraction>15500||typeof game!=='undefined'&&game>=0||typeof act!=='undefined'&&act||typeof flying!=='undefined'&&flying||document.querySelector('.modal:not(.hidden)'))return;
    const beats=['curious','stretch','playful'];
    const beat=beats[Math.floor(Math.random()*beats.length)];
    if(typeof setReaction==='function')setReaction(beat,beat==='stretch'?1750:beat==='curious'?1450:1050);
    if(typeof earBoostUntil!=='undefined')earBoostUntil=now+900;
    if(typeof targetLookX!=='undefined'){
      targetLookX=beat==='curious'?(Math.random()<.5?-1:1)*.8:(Math.random()-.5)*.35;
      targetLookY=beat==='curious'?.15:(Math.random()-.5)*.2;
      resetLookAt=now+1700;
    }
    if(typeof hint!=='undefined'&&beat==='stretch')hint.textContent='Потянулся, выгнул спинку и снова уютно устроился.';
    else if(typeof hint!=='undefined'&&beat==='curious')hint.textContent='Кажется, котик услышал что-то интересное…';
    else if(typeof hint!=='undefined')hint.textContent='Хвостик дрогнул — кажется, он зовёт поиграть.';
  },500);
  setInterval(()=>{
    if(!resetLookAt||performance.now()<resetLookAt)return;
    if(typeof targetLookX!=='undefined'){targetLookX=0;targetLookY=0;}
    resetLookAt=0;
  },250);
})();


/* Cozy Cat animation polish: soft aura, orbiting glints and tactile feedback. */
(() => {
  'use strict';
  const cat = document.getElementById('catWrap');
  if (!cat) return;

  const style = document.createElement('style');
  style.textContent = `
    .cat-wrap.awake { isolation:isolate; }
    .cat-wrap.awake::before {
      content:""; position:absolute; z-index:-1; pointer-events:none;
      inset:5%; border-radius:48%;
      background:radial-gradient(ellipse at 50% 58%,#ffd6a51c 0%,#e9a8ff12 42%,transparent 72%);
      filter:blur(8px); opacity:.55;
      animation:cozyAura 5.8s ease-in-out infinite;
    }
    .cat-wrap.cozy-touch::before { animation-duration:1.15s; opacity:.95; }
    .cozy-orbit { position:absolute; z-index:4; inset:-5%; pointer-events:none; overflow:visible; }
    .cozy-orbit i {
      position:absolute; left:var(--x); top:var(--y); width:6px; height:6px;
      background:#fff0bd; border-radius:1px;
      box-shadow:0 0 8px 2px #ffd9a088;
      opacity:0; transform:scale(.45) rotate(45deg);
      animation:cozyGlint var(--duration) ease-in-out var(--delay) infinite;
    }
    .cozy-orbit i:nth-child(2n) { width:4px;height:4px;background:#ffc6e5;box-shadow:0 0 8px 2px #f4a8d788; }
    .cozy-spark {
      position:absolute; z-index:6; width:5px;height:5px; border-radius:1px;
      pointer-events:none; background:#fff0bd; box-shadow:0 0 10px 3px #ffd9a088;
      animation:cozyBurst .72s cubic-bezier(.16,.7,.25,1) forwards;
    }
    .cozy-spark.pink { background:#ffc6e5;box-shadow:0 0 10px 3px #f4a8d788; }
    #cozyQuestBtn { transition:transform .22s ease,filter .22s ease,box-shadow .22s ease; }
    #cozyQuestBtn:hover { transform:translateY(-2px);filter:brightness(1.12);box-shadow:0 8px 22px #09061199; }
    #cozyQuestBtn:active { transform:translateY(1px) scale(.97); }
    .cq-card { animation:cozyPanelIn .42s cubic-bezier(.18,.82,.22,1) both; }
    .cq-task { animation:cozyTaskIn .38s cubic-bezier(.18,.82,.22,1) both; }
    .cq-task:nth-child(2) { animation-delay:45ms; }
    .cq-task:nth-child(3) { animation-delay:90ms; }
    .cq-task:nth-child(4) { animation-delay:135ms; }
    .cq-task.done .cq-icon { animation:cozyDone .48s cubic-bezier(.2,1.5,.4,1) both; }
    #tools button { transition:transform .2s cubic-bezier(.2,.8,.2,1),filter .2s; }
    #tools button:hover { transform:translateY(-3px) rotate(-5deg);filter:brightness(1.2); }
    #tools button:active { transform:translateY(1px) scale(.91); }
    @keyframes cozyAura {
      0%,100% { transform:scale(.94);opacity:.38; }
      50% { transform:scale(1.08);opacity:.82; }
    }
    @keyframes cozyGlint {
      0%,100% { opacity:0;transform:translateY(5px) scale(.45) rotate(45deg); }
      35%,65% { opacity:.9;transform:translateY(-5px) scale(1) rotate(135deg); }
    }
    @keyframes cozyBurst {
      0% { opacity:0;transform:translate(0,0) scale(.35) rotate(0); }
      20% { opacity:1; }
      100% { opacity:0;transform:translate(var(--dx),var(--dy)) scale(0) rotate(150deg); }
    }
    @keyframes cozyPanelIn {
      from { opacity:0;transform:translateY(14px) scale(.96); }
      to { opacity:1;transform:translateY(0) scale(1); }
    }
    @keyframes cozyTaskIn {
      from { opacity:0;transform:translateY(8px); }
      to { opacity:1;transform:translateY(0); }
    }
    @keyframes cozyDone {
      0% { transform:scale(.7) rotate(-10deg); }
      65% { transform:scale(1.18) rotate(7deg); }
      100% { transform:scale(1) rotate(0); }
    }
    @media (prefers-reduced-motion:reduce) {
      .cat-wrap.awake::before,.cozy-orbit i,.cozy-spark,.cq-card,.cq-task,.cq-task.done .cq-icon {
        animation:none!important;
      }
      #cozyQuestBtn,#tools button { transition:none!important; }
    }
  `;
  document.head.appendChild(style);

  const orbit = document.createElement('span');
  orbit.className = 'cozy-orbit';
  orbit.setAttribute('aria-hidden','true');
  for (let i=0;i<6;i++) {
    const glint=document.createElement('i');
    const angle=(Math.PI*2*i)/6;
    glint.style.setProperty('--x',(50+Math.cos(angle)*43)+'%');
    glint.style.setProperty('--y',(50+Math.sin(angle)*43)+'%');
    glint.style.setProperty('--duration',(2.8+(i%3)*.65)+'s');
    glint.style.setProperty('--delay',(-i*.47)+'s');
    orbit.appendChild(glint);
  }
  cat.appendChild(orbit);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const burst = (x,y) => {
    if (reduced.matches) return;
    const rect=cat.getBoundingClientRect();
    const px=Math.max(0,Math.min(rect.width,x-rect.left));
    const py=Math.max(0,Math.min(rect.height,y-rect.top));
    for(let i=0;i<7;i++){
      const a=(Math.PI*2*i)/7+(Math.random()-.5)*.24;
      const distance=18+Math.random()*18;
      const spark=document.createElement('span');
      spark.className='cozy-spark'+(i%3===0?' pink':'');
      spark.style.left=px+'px'; spark.style.top=py+'px';
      spark.style.setProperty('--dx',(Math.cos(a)*distance)+'px');
      spark.style.setProperty('--dy',(Math.sin(a)*distance-8)+'px');
      cat.appendChild(spark);
      spark.addEventListener('animationend',()=>spark.remove(),{once:true});
    }
  };

  let touchTimer=0;
  cat.addEventListener('pointerdown',e=>{
    if (reduced.matches) return;
    cat.classList.add('cozy-touch');
    clearTimeout(touchTimer);
    touchTimer=setTimeout(()=>cat.classList.remove('cozy-touch'),620);
    burst(e.clientX,e.clientY);
  },{passive:true});
  cat.addEventListener('pointerup',()=> {
    clearTimeout(touchTimer);
    touchTimer=setTimeout(()=>cat.classList.remove('cozy-touch'),220);
  },{passive:true});
  cat.addEventListener('pointercancel',()=>cat.classList.remove('cozy-touch'),{passive:true});
})();


/* Ambient life: drifting fireflies and rare shooting stars around the room. */
(() => {
  'use strict';
  const scene=document.querySelector('.scene');
  if(!scene)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const style=document.createElement('style');
  style.textContent=`
    .cozy-atmosphere{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none}
    .cozy-firefly{position:absolute;width:3px;height:3px;border-radius:50%;background:#ffe9ad;
      box-shadow:0 0 7px 2px #f8d78a88;opacity:0;
      animation:cozyDrift var(--duration) ease-in-out var(--delay) infinite alternate}
    .cozy-firefly.pink{background:#ffc6e5;box-shadow:0 0 8px 2px #f4a8d788}
    .cozy-meteor{position:absolute;top:var(--top);left:-15%;width:68px;height:1px;
      background:linear-gradient(90deg,transparent,#fff8d8,transparent);
      filter:drop-shadow(0 0 4px #ffe9ad);opacity:0;transform:rotate(22deg);
      animation:cozyMeteor 1.15s ease-out forwards}
    @keyframes cozyDrift{
      0%{opacity:.08;transform:translate(0,0) scale(.65)}
      45%{opacity:.8}
      100%{opacity:.22;transform:translate(var(--dx),var(--dy)) scale(1.25)}
    }
    @keyframes cozyMeteor{
      0%{opacity:0;transform:translate(0,0) rotate(22deg)}
      12%{opacity:.9}
      100%{opacity:0;transform:translate(135vw,34vh) rotate(22deg)}
    }
    @media(prefers-reduced-motion:reduce){.cozy-firefly,.cozy-meteor{animation:none!important;display:none!important}}
  `;
  document.head.appendChild(style);
  const layer=document.createElement('div');
  layer.className='cozy-atmosphere';
  layer.setAttribute('aria-hidden','true');
  scene.insertBefore(layer,scene.firstChild);
  for(let i=0;i<9;i++){
    const dot=document.createElement('i');
    dot.className='cozy-firefly'+(i%4===0?' pink':'');
    dot.style.left=(7+((i*37)%87))+'%';
    dot.style.top=(13+((i*29)%72))+'%';
    dot.style.setProperty('--dx',((i%2?1:-1)*(12+(i*7)%28))+'px');
    dot.style.setProperty('--dy',(-10-(i*11)%34)+'px');
    dot.style.setProperty('--duration',(4.5+(i%4)*1.7)+'s');
    dot.style.setProperty('--delay',(-i*.83)+'s');
    layer.appendChild(dot);
  }
  let meteorTimer=0;
  const scheduleMeteor=()=>{
    if(reduced.matches||document.hidden)return;
    meteorTimer=window.setTimeout(()=>{
      if(!reduced.matches&&!document.hidden){
        const meteor=document.createElement('i');
        meteor.className='cozy-meteor';
        meteor.style.setProperty('--top',(8+Math.random()*34)+'%');
        layer.appendChild(meteor);
        meteor.addEventListener('animationend',()=>meteor.remove(),{once:true});
      }
      scheduleMeteor();
    },18000+Math.random()*18000);
  };
  scheduleMeteor();
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(meteorTimer);}
    else scheduleMeteor();
  });
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches)clearTimeout(meteorTimer);
    else scheduleMeteor();
  });
})();
