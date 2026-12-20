'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CAT=Object.fromEntries(CATS.map(c=>[c.id,c])), Q={};
for(const c of CATS)for(const q of c.qs)Q[q.id]={...q,cat:c.id};
for(const q of OLD)Q[q.id]=q;
/* فئات صورتها شعار كتابي: المعرف ولون الخلفية */
const LOGOS={naruto:'#fff',onepiece:'#fff',aot:'#fff',conan:'#fff',dragonball:'#fff',minecraft:'#fff',shooters:'#000',pokemon:'#fff',sponge:'#fff',disney:'#fff',oldtoons:'#fff',harry:'#1b1512',hilal:'#ffffff',gta:'#ffffff',nintendo:'#b73000',gow:'#ffffff',assassin:'#ffffff',demonslayer:'#ffffff',hunter:'#ffffff',deathnote:'#ffffff',jjk:'#ffffff',bleach:'#ffffff',lotr:'#ffffff',batman:'#ffffff',spiderman:'#ffffff',marvel:'#ffffff',youtube:'#ffffff',starwars:'#000000',brands:'#ffffff',ucl:'#ffffff'};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
/* صورة اختارها اللاعب من جهازه: تنحفظ بمتصفحه بس وما تنرفع لأي مكان */
const mine={};for(const c of CATS){const p=load('fz.pic.'+c.id,null);if(typeof p==='string'&&p.startsWith('data:image/'))mine[c.id]=p}
/* صورة باور ثمنيل من قناتهم ينعرض من يوتيوب، وإذا ما فتح ترجع الصورة المحلية */
const YT={powr:'https://i.ytimg.com/vi/PPGKcdDLKu4/hq720.jpg'};
const icon=c=>`<img class="pic${!mine[c.id]&&LOGOS[c.id]?` lg" style="background:${LOGOS[c.id]}`:''}" src="${mine[c.id]||YT[c.id]||`img/cat/${c.id}.webp?v=4`}" ${YT[c.id]?`onerror="this.onerror=null;this.src='img/cat/${c.id}.webp'"`:''} alt="" draggable="false">`;
const T1=60,T2=20,SIDES=['A','B'];
/* وسائل المساعدة: كل فريق يختار 3 قبل اللعب، وكل وحدة تنلعب مرة. when: b = قبل اختيار السؤال، q = وقت السؤال */
const AIDS={
  dbl:['دبل النقاط','نقاط السؤال الجاي مضاعفة','b'],wheel:['عجلة الحظ','لفها ونصيبك يجيك','b'],
  two:['إجابتين','لكم محاولتين بنفس السؤال','q'],block:['بلوك الخصم','الخصم ما يجاوب على هالسؤال','q'],
  swap:['غير السؤال','سؤال ثاني بنفس النقاط','q'],hint:['تلميح','أول حرف من كل كلمة','q'],time:['+30 ثانية','وقت زيادة','q']};
const WHEEL=[['+200',200],['ولا شي',0],['+400',400],['-200',-200],['دبل',0,'dbl'],['الخصم \u2066-200\u2069',0,'foe'],['+600',600],['-400',-400]];
const aidsOf=(g,i)=>g.aid?.[i]||['dbl','hint','time'];

/* ---------- الحسابات (محفوظة على الجهاز، والباسوورد مشفر ما ينحفظ كنص) ---------- */
let me=load('fz.me',null), acc=me&&load('fz.u.'+me,null);
if(!acc)me=null;
const save=()=>{if(me)localStorage.setItem('fz.u.'+me,JSON.stringify(acc))};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(pw,salt){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:210000},k,256));
}
async function auth(mode,email,pw){
  email=email.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return 'اكتب إيميل صحيح';
  if(pw.length<6)return 'الباسوورد لازم 6 خانات أو أكثر';
  const u=load('fz.u.'+email,null);
  if(mode==='new'){
    if(u)return 'هذا الإيميل مسجل من قبل، ادخل من تسجيل الدخول';
    const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
    acc={salt,hash:await hash(pw,salt),used:{},games:0,game:null};
  }else{
    if(!u||await hash(pw,u.salt)!==u.hash)return 'الإيميل أو الباسوورد غلط';
    acc=u;
  }
  me=email;save();localStorage.setItem('fz.me',JSON.stringify(me));return '';
}

/* ---------- الصوت (واطي) ---------- */
let mute=load('fz.mute',false);const snd={};
function play(n,v=.18){if(mute)return;const a=snd[n]??=new Audio('sounds/'+n+'.wav');a.volume=v;a.currentTime=0;a.play().catch(()=>{})}

/* ---------- الأسئلة: ما يتكرر سؤال انفتح في نفس الحساب ---------- */
const fresh=(c,v)=>c.qs.filter(q=>q.v===v&&!acc.used[q.id]);
const gamesLeft=c=>Math.min(...[200,400,600].map(v=>fresh(c,v).length>>1));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- نافذة تأكيد ---------- */
function ask(text,yes,fn,alt,altFn){
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="house" role="dialog"><div>${text}</div><div class="row"><button class="btn ghost" data-x>إلغاء</button>${alt?`<button class="btn ghost" data-z>${alt}</button>`:''}<button class="btn" data-y>${yes}</button></div></div>`;
  m.onclick=e=>{if(e.target===m||e.target.closest('[data-x]'))m.remove();else if(e.target.closest('[data-z]')){m.remove();altFn()}else if(e.target.closest('[data-y]')){m.remove();fn()}};
  document.body.append(m);m.querySelector('[data-x]').focus();
}

let view=null,setup=null,timer=null;
const G=()=>acc.game;
function show(v){view=v;clearInterval(timer);({login,home,pick,board,question,end})[v]();scrollTo(0,0)}
const tools=()=>`<button class="btn ghost" data-do="mute">${mute?'شغل الصوت':'اكتم الصوت'}</button><button class="btn ghost" data-do="full">ملء الشاشة</button>`;

function login(mode='in'){
  app.innerHTML=`<div class="center"><div><div class="logo"><b>فزعة</b><span>تحدي الأسئلة بين فريقين</span></div>
  <form class="house login"><div class="tabs"><button type="button" data-m="in" class="${mode==='in'?'on':''}">تسجيل الدخول</button><button type="button" data-m="new" class="${mode==='new'?'on':''}">حساب جديد</button></div>
  <input name="email" type="email" placeholder="الإيميل" aria-label="الإيميل" autocomplete="username" dir="auto" required>
  <input name="pw" type="password" placeholder="الباسوورد" aria-label="الباسوورد" autocomplete="${mode==='new'?'new-password':'current-password'}" dir="auto" required>
  <div class="err" role="alert"></div><button class="btn">${mode==='new'?'سجل حساب':'ادخل'}</button><div class="note">حسابك محفوظ على هذا الجهاز وهذا المتصفح</div></form></div></div>`;
  const f=$('form');
  f.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-m]');if(b)login(b.dataset.m)};
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.btn');b.disabled=true;
    let r;try{r=await auth(mode,f.email.value,f.pw.value)}catch{r='المتصفح رفض حفظ الحساب'}
    if(r){f.querySelector('.err').textContent=r;b.disabled=false}else show('home')};
}
function home(){
  const all=CATS.flatMap(c=>c.qs),total=all.length,used=all.filter(q=>acc.used[q.id]).length;
  app.innerHTML=`<div class="top"><h1></h1>${tools()}<button class="btn ghost" data-do="logout">تسجيل خروج</button></div>
  <div class="center" style="min-height:calc(100vh - 110px)"><div class="col"><div class="logo"><b>فزعة</b><span>${esc(me)}</span></div>
  <div class="stats"><div><b>${acc.games}</b>لعبة خلصت</div><div><b>${total-used}</b>سؤال جديد باقي</div><div><b>${CATS.length}</b>فئة</div></div>
  ${G()?'<button class="btn" data-do="resume">كمل اللعبة</button>':''}<button class="btn ${G()?'ghost':''}" data-do="new">لعبة جديدة</button><a class="note" style="color:inherit" href="credits.html">مصادر الصور</a></div></div>`;
}
function pick(){
  setup??={names:['',''],cats:Array(6).fill(null),aids:[[],[]]};const ready=setup.cats.every(Boolean)&&setup.aids.every(a=>a.length===3);
  const groups=[...new Set(CATS.map(c=>c.group))],n=setup.cats.filter(Boolean).length,t=setup.cats.indexOf(null)<3?0:1;
  const nm=i=>esc(setup.names[i]||(i?'الفريق الثاني':'الفريق الأول'));
  app.innerHTML=`<div class="top"><h1>${setup.edit?'اضغط على الفئة اللي تبي تغير صورتها':'اختاروا الفئات'}</h1><button class="btn ${setup.edit?'':'ghost'}" data-do="pics">${setup.edit?'خلصت تغيير الصور':'غير صور الفئات'}</button><button class="btn ghost" data-do="home">رجوع</button></div>
  <div class="teams">${[0,1].map(i=>`<label class="t${SIDES[i]}"><input data-name="${i}" maxlength="18" placeholder="${i?'اسم الفريق الثاني':'اسم الفريق الأول'}" value="${esc(setup.names[i])}"><div class="picked">${[0,1,2].map(k=>{const c=CAT[setup.cats[i*3+k]];return `<span class="slot ${c?'full':''}">${c?icon(c)+c.name:''}</span>`}).join('')}</div></label>`).join('')}</div>
  <div class="turnnote sm">كل فريق يختار 3 وسائل مساعدة</div>
  <div class="teams">${[0,1].map(i=>`<div class="aidpick ${SIDES[i]}">${Object.entries(AIDS).map(([k,a])=>{const on=setup.aids[i].includes(k);return `<button data-pa="${k}" data-t="${i}" aria-pressed="${on}" class="${on?'on':''}" ${!on&&setup.aids[i].length>2?'disabled':''}><b>${a[0]}</b><small>${a[1]}</small></button>`}).join('')}</div>`).join('')}</div>
  <div class="turnnote" id="tn">${n<6?'الدور على '+nm(t)+' يختار فئة':(ready?'كل شي جاهز':'الفئات جاهزة، باقي وسائل المساعدة')}</div>
  <div class="wrap">${groups.map(g=>`<h2>${g}</h2><div class="cats">${CATS.filter(c=>c.group===g).map(c=>{const k=setup.cats.indexOf(c.id),l=gamesLeft(c);return `<button class="cat ${k>=0?SIDES[k/3|0]:''} ${l?'':'out'}" data-cat="${c.id}">${icon(c)}<b>${c.name}</b><small>${l?(l===1?'باقي لعبة وحدة':l===2?'باقي لعبتين':l<=10?'باقي '+l+' ألعاب':'باقي '+l+' لعبة'):'خلصت أسئلتها'}</small></button>`}).join('')}</div>`).join('')}</div>
  <div class="bar"><button class="btn ghost" data-do="rand">اختيار عشوائي</button><button class="btn" data-do="start" ${ready?'':'disabled'}>ابدأ اللعب</button></div>`;
  app.querySelectorAll('[data-name]').forEach(x=>x.oninput=()=>{setup.names[x.dataset.name]=x.value;if(setup.cats.includes(null))$('#tn').textContent='الدور على '+(setup.names[t].trim()||(t?'الفريق الثاني':'الفريق الأول'))+' يختار فئة'});
}
async function setPic(c,file){
  try{
    const b=await createImageBitmap(file),s=Math.max(640/b.width,480/b.height),v=document.createElement('canvas');v.width=640;v.height=480;
    const x=v.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,640,480);x.drawImage(b,(640-b.width*s)/2,(480-b.height*s)/3,b.width*s,b.height*s);
    const u=v.toDataURL('image/webp',.82);localStorage.setItem('fz.pic.'+c.id,JSON.stringify(u));mine[c.id]=u;if(view==='pick')repick();
  }catch(e){ask(e.name==='QuotaExceededError'?'امتلت مساحة الصور بالمتصفح. رجع صورة فئة ثانية للأصلية وجرب مرة ثانية.':'الملف هذا ما ينفتح كصورة. جرب JPG أو PNG.','تمام',()=>{})}
}
function choose(c){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>i.files[0]&&setPic(c,i.files[0]);i.click()}
function repick(){const y=scrollY;pick();scrollTo(0,y)}
function start(){
  acc.game={names:setup.names.map((n,i)=>n.trim()||(i?'الفريق الثاني':'الفريق الأول')),score:[0,0],turn:0,aid:setup.aids,aids:[{},{}],dbl:false,cur:null,last:null,
    cats:setup.cats.map(id=>({id,q:[200,400,600].flatMap(v=>shuffle(fresh(CAT[id],v)).slice(0,2).map(q=>q.id))})),done:{}};
  setup=null;save();show('board');
}
/* سؤال بديل بنفس الفئة والنقاط، مو موجود على اللوحة */
function spare(id){const g=G(),q=Q[id],on=new Set(g.cats.flatMap(c=>c.q));return shuffle(fresh(CAT[q.cat],q.v).filter(x=>!on.has(x.id)))[0]}
function spin(){
  const g=G(),t=g.turn,n=WHEEL.length,k=crypto.getRandomValues(new Uint32Array(1))[0]%n,w=WHEEL[k];
  /* النتيجة تنحفظ قبل الحركة عشان تحديث الصفحة ما يعيد اللفة */
  g.aids[t].wheel=1;g.last=null;g.score[t]+=w[1];if(w[2]==='dbl')g.dbl=true;if(w[2]==='foe')g.score[1-t]-=200;save();play('click',.2);
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="wheelbox"><div class="pin"></div><div class="wheel">${WHEEL.map((x,i)=>`<span dir="${/^[+-]/.test(x[0])?'ltr':'rtl'}" style="transform:rotate(${i*360/n}deg)">${x[0]}</span>`).join('')}</div><div class="wres" role="status"></div><button class="btn" hidden>تمام</button></div>`;
  document.body.append(m);const e=m.querySelector('.wheel'),a=e.animate([{transform:'rotate(0)'},{transform:`rotate(${360*5-k*360/n}deg)`}],{duration:4200,easing:'cubic-bezier(.15,.7,.15,1)',fill:'forwards'});
  const stop=()=>{m.querySelector('.wres').textContent=w[2]==='dbl'?'دبل! السؤال الجاي نقاطه مضاعفة':w[2]==='foe'?`ينقص من ${g.names[1-t]} 200`:w[1]?`${g.names[t]} \u2066${w[1]>0?'+':'-'}${Math.abs(w[1])}\u2069`:'ولا شي، حظ أوفر';const b=m.querySelector('.btn');b.hidden=false;b.focus();b.onclick=()=>{m.remove();board()}};
  a.onfinish=stop;
}
function scorebar(inQ){
  const g=G();
  return `<div class="score">${[0,1].map(i=>{const a=g.aids[i],mine=g.turn===i,c=g.cur,
    aid=(k,t,ok)=>`<button data-aid="${k}" data-t="${i}" class="${a[k]?'used':''} ${k==='dbl'&&mine&&g.dbl?'armed':''}" ${a[k]||!ok?'disabled':''}>${t}</button>`;
    return `<div class="team ${SIDES[i]} ${mine?'on':''}" style="${i?'grid-column:-2':''}"><span class="n">${esc(g.names[i])}</span>
    <button class="pm" data-adj="-100" data-t="${i}" aria-label="نقص">−</button><span class="s">${g.score[i]}</span><button class="pm" data-adj="100" data-t="${i}" aria-label="زود">+</button>
    <span class="aid">${aidsOf(g,i).map(k=>aid(k,AIDS[k][0],mine&&(AIDS[k][2]==='b'?!inQ&&!g.dbl:inQ&&!c.open&&c.phase===0&&(k!=='swap'||!!spare(c.id))))).join('')}</span></div>`}).join('<div class="who"></div>')}</div>`;
}
function board(){
  const g=G();
  app.innerHTML=`<div class="boardpage"><div class="top"><h1>الدور على ${esc(g.names[g.turn])}${g.dbl?' (دبل)':''}</h1>${g.last?'<button class="btn ghost" data-do="undo">تراجع عن آخر نتيجة</button>':''}${tools()}<button class="btn ghost" data-do="finish">إنهاء اللعبة</button><button class="btn ghost" data-do="home">الرئيسية</button></div>
  <div class="board">${g.cats.map(c=>`<div class="house"><div class="door">${icon(CAT[c.id])}<b>${CAT[c.id].name}</b></div><div class="pts">${c.q.map(q=>`<button class="pt" data-q="${q}" ${g.done[q]?'disabled':''}>${Q[q].v}</button>`).join('')}</div></div>`).join('')}</div>${scorebar(false)}</div>`;
}
function openQ(id){
  const g=G();if(g.done[id]||g.cur)return;
  acc.used[id]=1;g.cur={id,phase:0,left:T1,open:false,hint:false,paused:false};save();play('click',.2);show('question');
}
const hintOf=a=>a.replace(/\([^)]*\)/g,'').trim().split(/\s+/).map(w=>w[0]+' _'.repeat(Math.max(0,[...w].length-1))).join('    ');
function question(){
  const g=G(),c=g.cur,q=Q[c.id],who=c.phase===0?g.turn:1-g.turn;
  app.innerHTML=`<div class="qpage"><div class="house qcard"><div class="qhead">${icon(CAT[q.cat])}${CAT[q.cat].name}<i>${q.v}${g.dbl?' دبل':''}</i></div>
  ${q.vid?`<img class="thumb" src="https://i.ytimg.com/vi/${q.vid}/hq720.jpg" alt="صورة المقطع" onerror="this.onerror=null;this.src=this.src.replace('hq720','hqdefault')">`:q.img?`<img class="flag" src="${q.img}" alt="علم">`:''}<div class="q">${esc(q.q)}</div>
  ${c.open?`<div class="ans">${esc(q.a)}</div>`:`${c.hint?`<div class="hint">${esc(hintOf(q.a))}</div>`:''}${c.two||c.block?`<div class="tags">${c.two?'<span>إجابتين</span>':''}${c.block?`<span>${esc(g.names[1-g.turn])} محظور</span>`:''}</div>`:''}<div class="clock ${c.phase<2?SIDES[who]:'end'}"></div>`}</div>
  <div class="acts">${c.open?`${[0,1].map(i=>c.block&&i!==g.turn?'':`<button class="btn ${SIDES[i]}" data-give="${i}">${esc(g.names[i])} جاوب صح</button>`).join('')}<button class="btn ghost" data-give="-1">محد جاوب</button>`
   :`<button class="btn" data-do="reveal">اظهر الجواب</button>${c.phase===0&&!c.block?`<button class="btn ${SIDES[1-g.turn]}" data-do="pass">حول الفرصة إلى ${esc(g.names[1-g.turn])}</button>`:''}${c.phase<2?`<button class="btn ghost" data-do="pause">${c.paused?'كمل الوقت':'وقف الوقت'}</button>`:''}`}</div>${scorebar(true)}</div>`;
  if(c.open)return;
  const draw=()=>{const e=$('.clock');if(e)e.textContent=c.phase<2?`${g.names[who]}  ${c.left}`:'انتهى الوقت'};draw();
  clearInterval(timer);
  if(c.phase<2&&!c.paused)timer=setInterval(()=>{
    if($('.modal'))return;
    c.left--;if(c.left<=5&&c.left>0)play('tick',.15);
    if(c.left<=0)return nextPhase();
    save();draw();
  },1000);
}
function nextPhase(){const c=G().cur;c.phase+=c.block?2:1;c.left=c.phase===1?T2:0;c.paused=false;save();question()}
function give(t){
  const g=G(),q=Q[g.cur.id];
  g.last={score:[...g.score],turn:g.turn,dbl:g.dbl,cur:{...g.cur}};
  if(t>=0){g.score[t]+=q.v*(g.dbl&&t===g.turn?2:1)}play('click',.2);
  g.done[q.id]=1;g.cur=null;g.dbl=false;g.turn=1-g.turn;save();
  show(Object.keys(g.done).length===36?'end':'board');
}
function end(){
  const g=G(),[a,b]=g.score;
  app.innerHTML=`<div class="center win"><div class="col" style="text-align:center"><div><b>${a===b?'تعادل':esc(g.names[a>b?0:1])}</b>${a===b?'':'<span style="font-size:30px">هم الفايزين</span>'}</div><div class="r">${esc(g.names[0])} <bdi dir="ltr">${a}</bdi><br>${esc(g.names[1])} <bdi dir="ltr">${b}</bdi></div>
  ${g.last?'<button class="btn ghost" data-do="undo">تراجع عن آخر نتيجة</button>':''}<button class="btn" data-do="close">إنهاء وحفظ</button></div></div>`;
}
const DO={
  home(){show('home')},resume(){const g=G();show(g.cur?'question':Object.keys(g.done).length===36?'end':'board')},
  new(){const go=()=>{acc.game=null;save();setup=null;show('pick')};G()?ask('عندك لعبة ما خلصت. إذا بديت جديدة تنحذف نتيجتها.','ابدأ جديدة',go):go()},
  logout(){me=acc=null;setup=null;localStorage.removeItem('fz.me');show('login')},
  mute(){mute=!mute;localStorage.setItem('fz.mute',mute);show(view)},
  full(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})},
  rand(){const l=shuffle(CATS.filter(c=>gamesLeft(c)&&!setup.cats.includes(c.id)));setup.cats=setup.cats.map(c=>c||l.pop()?.id||null);setup.aids.forEach(a=>{for(const k of shuffle(Object.keys(AIDS)))if(a.length<3&&!a.includes(k))a.push(k)});repick()},
  pics(){setup.edit=!setup.edit;repick()},
  start,reveal(){G().cur.open=true;save();show('question')},pass(){nextPhase()},
  pause(){const c=G().cur;c.paused=!c.paused;save();question()},
  undo(){const g=G(),l=g.last;if(!l)return;delete g.done[l.cur.id];g.score=l.score;g.turn=l.turn;g.dbl=l.dbl;g.cur=l.cur;g.last=null;save();show('question')},
  finish(){ask('تنهي اللعبة الحين وتشوفون النتيجة؟','إنهاء اللعبة',()=>show('end'))},
  close(){acc.games++;acc.game=null;save();show('home')}
};
app.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.do)return DO[d.do]();
  if(d.q)return openQ(d.q);
  if(d.give)return give(+d.give);
  if(d.adj){G().score[d.t]+=+d.adj;save();b.parentElement.querySelector('.s').textContent=G().score[d.t];return}
  if(d.pa){const a=setup.aids[d.t],k=a.indexOf(d.pa);if(k>=0)a.splice(k,1);else if(a.length<3)a.push(d.pa);play('click',.2);return repick()}
  if(d.cat){
    const c=CAT[d.cat],k=setup.cats.indexOf(d.cat);
    if(setup.edit)return mine[c.id]?ask(`صورة ${c.name} الحين من جهازك.`,'اختار صورة ثانية',()=>choose(c),'رجع الأصلية',()=>{delete mine[c.id];localStorage.removeItem('fz.pic.'+c.id);repick()}):choose(c);
    if(k>=0){setup.cats[k]=null;return repick()}
    if(!gamesLeft(c))return ask(`خلصتوا أسئلة ${c.name}. إذا رجعتها بتتكرر عليكم أسئلة لعبتوها.`,'رجع أسئلتها',()=>{for(const q of c.qs)delete acc.used[q.id];save();repick()});
    const s=setup.cats.indexOf(null);if(s>=0){setup.cats[s]=d.cat;play('click',.2);repick()}
    return;
  }
  if(d.aid){
    const g=G(),a=g.aids[g.turn];
    if(d.aid==='dbl'){a.dbl=1;g.dbl=true;save();return board()}
    if(d.aid==='wheel')return spin();
    if(d.aid==='swap'){const n=spare(g.cur.id);if(!n)return;const c=g.cats.find(c=>c.q.includes(g.cur.id));c.q[c.q.indexOf(g.cur.id)]=n.id;acc.used[n.id]=1;a.swap=1;g.cur={...g.cur,id:n.id,left:T1,hint:false,paused:false};save();return show('question')}
    a[d.aid]=1;if(d.aid==='two'||d.aid==='block')g.cur[d.aid]=true;else if(d.aid==='hint')g.cur.hint=true;else g.cur.left+=30;save();question();
  }
};
show(me?'home':'login');
