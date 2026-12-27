{
const {names,cards,deck,sits}=window.DATA, app=document.getElementById('app'), dlg=document.getElementById('dlg');
// ---- хто вчиться: код приходить у посиланні (#k=…), у коді сторінки його немає
// #view — перегляд для викладачки: код студентки забуваємо, у базу нічого не пишемо
if(location.hash==='#view'){try{localStorage.removeItem('qa-code')}catch{}}
let CODE='';{const m=location.hash.match(/^#k=([0-9a-f]{16,64})$/);try{if(m){localStorage.setItem('qa-code',m[1]);history.replaceState(null,'',location.pathname)}CODE=m?m[1]:localStorage.getItem('qa-code')||''}catch{CODE=m?m[1]:''}}
const KEY='qa-phrases-v1'+(CODE?'.'+CODE.slice(0,8):'');
const SB='https://zuegojpfhgigsvyrnymt.supabase.co/rest/v1/rpc/',SBK='sb_publishable__Xn8xRhne9Hp2ckaXu6xCQ_MOe52bng',LESSON='QA vocabulary · phrases trainer';
const rpc=async(f,b,keep)=>{const x=await fetch(SB+f,{method:'POST',keepalive:!!keep,headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(b)});if(!x.ok)throw new Error(x.status);return x.status===204?null:x.json()};
// Крок = рівень Блума. gap — через скільки днів наступна зустріч після успіху.
const STEPS=[
 {n:'Знайомлюсь',d:'сьогодні',gap:1},
 {n:'Згадую',d:'через 1 день',gap:3},
 {n:'Розумію',d:'через 3 дні',gap:7},
 {n:'Застосовую',d:'через 7 днів',gap:14},
 {n:'Аналізую',d:'через 14 днів',gap:30},
 {n:'Створюю',d:'через 30 днів',gap:60}];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pl=(n,a,b,c)=>{const m=n%100,k=n%10;return n+' '+(m>10&&m<20?c:k===1?a:k>1&&k<5?b:c)};
const phr=n=>pl(n,'фраза','фрази','фраз'), phrA=n=>pl(n,'фразу','фрази','фраз');

const EMPTY=()=>({it:{},set:[],own:[],texts:[],talk:[],log:{},del:{},max:10,ts:0});
let S=EMPTY(), memOnly=false, note='';
const valid=o=>o&&typeof o==='object'&&o.it&&typeof o.it==='object'&&Array.isArray(o.set)&&Array.isArray(o.own);
try{const o=JSON.parse(localStorage.getItem(KEY));if(valid(o))S={...S,...o}}catch{}
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));memOnly=false}catch{memOnly=!CODE}};
const save=()=>{S.ts=Date.now();local();push()};
// ---- база: спершу читаємо й об'єднуємо, тільки потім пишемо
let loaded=false,dirty=false,tm=0,busy=false;
const status=t=>{document.getElementById('sync').textContent=t};
const merge=(a,b)=>{const n=a.ts>=b.ts?a:b,o={...EMPTY(),...n,it:{},del:{...a.del}};
 for(const[k,v]of Object.entries(b.del||{}))o.del[k]=Math.max(o.del[k]||0,v);
 for(const s of[a,b])for(const[k,v]of Object.entries(s.it))if((v.u||0)>=(o.del[k]||0)&&(!o.it[k]||(v.u||0)>(o.it[k].u||0)))o.it[k]=v;
 const uni=(x,y,f)=>[...new Map([...x,...y].map(e=>[f(e),e])).values()];
 o.own=uni(a.own,b.own,e=>e.id);o.texts=uni(a.texts||[],b.texts||[],e=>e.d+e.x).sort((x,y)=>y.d-x.d);
 o.talk=uni(a.talk||[],b.talk||[],e=>e.d+e.n+e.ph.join()).sort((x,y)=>y.d-x.d);o.log={...a.log};for(const[k,v]of Object.entries(b.log||{}))if(!o.log[k]||v[0]>o.log[k][0])o.log[k]=v;
 o.set=n.set.filter(id=>!o.it[id]);return o};
const pack=()=>{const n=Array(7).fill(0);live().forEach(id=>n[S.it[id].st]++);const a={'Зведення':`У роботі: ${live().length}. `+STEPS.map((s,i)=>`${s.n}: ${n[i]}`).join(', ')+`. Пройдено всі сходинки: ${n[6]}`,'Важкі фрази':hardIds().map(id=>`${P.get(id).ph} (помилок: ${S.it[id].bad})`).join('; ')||'немає'};
 if(S.own.length)a['Власні фрази']=S.own.map(o=>`${o.ph}: ${o.s.replace(/[\[\]]/g,'')}`).join('\n');
 if(S.talk.length)a['Говоріння на час']=S.talk.slice(0,20).map(t=>`${dstr(t.d)}, ${t.n}: ${t.ph.join(', ')||'жодної фрази'}`).join('\n');
 S.texts.slice(0,20).forEach((t,i)=>a[`Текст ${S.texts.length-i} (${dstr(t.d)})`]=`${t.q}\nФрази: ${t.ph.join(', ')}\n${t.x}`);
 return{p_code:CODE,p_lesson:LESSON,p_answers:{...a,_state:S,_page:location.origin+location.pathname},p_score:{selected:live().length+setIds().length,mastered:n[6]},p_submitted:false}};
const flush=async keep=>{clearTimeout(tm);if(!CODE||!dirty)return;if(!loaded)return pull();if(busy){tm=setTimeout(flush,1500);return}
 busy=true;dirty=false;try{const b=pack();await rpc('save_hw',b,keep&&JSON.stringify(b).length<6e4);status('Збережено')}catch{dirty=true;status('Немає зв’язку. Збережу, щойно з’явиться');tm=setTimeout(flush,15000)}busy=false};
const push=()=>{if(!CODE)return;dirty=true;clearTimeout(tm);tm=setTimeout(flush,1200)};
const pull=async()=>{if(!CODE)return status('Режим перегляду: у базу не зберігається');status('Завантажую прогрес…');
 try{const d=(await rpc('get_my_hw',{p_code:CODE,p_lesson:LESSON}))?.[0];if(!d){status('Посилання не розпізнано. Напиши викладачці');return}
  loaded=true;note=d.teacher_comment||'';const o=d.answers&&d.answers._state;if(valid(o)){S=merge(S,{...EMPTY(),...o});S.own.forEach(addOwn);local()}
  status('Збережено');if(!['ses','done','talk'].includes(view)&&!dlg.open)go(view);if(S.ts&&(!o||S.ts>o.ts))dirty=true;if(dirty)flush()}
 catch{status('Немає зв’язку. Прогрес поки в цьому браузері');clearTimeout(tm);tm=setTimeout(pull,15000)}};
addEventListener('visibilitychange',()=>{if(document.hidden)flush(true)});addEventListener('online',()=>loaded?flush():pull());

// ---- індекс фраз
const P=new Map(), C=new Map(cards.map(c=>[c.id,c]));
for(const c of cards)for(const [ph,uk,s,id] of c.c){const ss=[].concat(s);P.set(id,{id,ph,uk,s:ss[0],ss,t:c.t,card:c})}
const addOwn=o=>P.set(o.id,{...o,ss:[o.s],card:null,own:true});
S.own.forEach(addOwn);
for(const c of cards)c.words=deck.filter(d=>d[4]===c.id).map(d=>d[0]);
const bare=deck.map((d,i)=>({w:d[0],uk:d[1],t:d[2],forms:d[3],card:d[4],ipa:d[5],i})).filter(d=>!d.card);
// у фрази може бути кілька речень: на кожній сходинці показуємо інше
const VAR={meet:0,gap:1,pick:2,ctx:0};
const form=(p,s=p.s)=>s.match(/\[(.+?)\]/)[1];
// короткий контекст (до 6 слів) сам фразу не підкаже, тому додаємо переклад
const thin=(p,s=p.s)=>(s.replace(/\[.+?\]/,'').match(/[a-z'’]+/gi)||[]).length<6;
const full=(p,s=p.s)=>esc(s).replace(/\[(.+?)\]/,'<mark>$1</mark>');
const gapd=(p,s=p.s)=>esc(s).replace(/\[(.+?)\]/,(_,x)=>'<span class="gap" aria-label="пропуск"></span>');

// ---- перевірка відповіді
const CON=[[/\blet's\b/g,'let us'],[/\bcan't\b/g,'can not'],[/\bcannot\b/g,'can not'],[/\bwon't\b/g,'will not'],[/n't\b/g,' not'],[/'m\b/g,' am'],[/'re\b/g,' are'],[/'ll\b/g,' will'],[/'d better\b/g,' had better'],[/'d\b/g,' would'],[/\b(it|that|what|there|he|she)'s\b/g,'$1 is']];
const norm=s=>{s=s.toLowerCase().replace(/[’‘`ʼ]/g,"'");CON.forEach(([a,b])=>s=s.replace(a,b));return s.replace(/\bsomebody\b/g,'someone').replace(/\bsth\b/g,'something').replace(/\bsb\b/g,'someone').replace(/[^a-z0-9%' ]+/g,' ').replace(/\s+/g,' ').trim()};
const bart=s=>norm(s).replace(/\b(a|an|the|my|our|your|his|her|their)\b/g,'').replace(/\s+/g,' ').trim();
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const check=(v,goods,base)=>{const x=norm(v);if(goods.some(g=>norm(g)===x))return'ok';
 if(base&&norm(base)===x)return'form';
 if(goods.some(g=>bart(g)===bart(v)))return'art';
 if(goods.some(g=>norm(g).length>6&&lev(norm(g),x)<=1))return'typo';return'no'};

// ---- рух сходинками
const move=(id,res)=>{const x=S.it[id]||(S.it[id]={st:0,due:today(),bad:0});x.u=Date.now();
 if(res==='ok'){x.due=today()+STEPS[Math.min(x.st,5)].gap;x.st=Math.min(6,x.st+1);x.run=0}
 else if(res==='help'){x.st=Math.max(1,x.st);x.due=today()+1}
 else{x.st=Math.max(1,x.st-1);x.due=today()+1;x.bad=(x.bad||0)+1}
 const l=S.log[today()]||(S.log[today()]=[0,0]);l[0]++;if(res==='ok')l[1]++;save()};
const live=()=>Object.keys(S.it).filter(id=>P.has(id));
const dueIds=()=>live().filter(id=>S.it[id].due<=today()).sort((a,b)=>S.it[a].due-S.it[b].due||S.it[b].st-S.it[a].st);
const setIds=()=>S.set.filter(id=>P.has(id)&&!S.it[id]);
const fresh=()=>live().filter(id=>S.it[id].st<=1).length;
const toggle=id=>{if(S.set.includes(id)){S.set=S.set.filter(x=>x!==id);save();return true}
 if(setIds().length>=S.max)return false;S.set.push(id);save();return true};

// ================= СЬОГОДНІ
let view='today';
const stairs=()=>{const n=Array(7).fill(0);live().forEach(id=>n[S.it[id].st]++);n[0]+=setIds().length;
 return `<div class="stairs">${STEPS.map((s,i)=>`<div class="t${[1,2,3,4,5,6][i]}" style="height:${92+i*24}px"><b>${n[i]}</b><span>${s.n}</span><small>${s.d}</small></div>`).join('')}</div>
 <p class="sm mut">Число на сходинці — скільки фраз чекають на це завдання. Впоралась сама — фраза піднімається. Помилилась — спускається на одну й повертається завтра.${n[6]?` Пройшли всі сходинки: ${phr(n[6])}.`:''}</p>`};
const warns=()=>{const w=[],due=dueIds().length,hard=live().filter(id=>S.it[id].bad>=3&&S.it[id].st<6);
 if(memOnly)w.push(['Прогрес зараз не зберігається','Браузер заборонив запис. Відкрий сторінку у звичайному вікні, не в приватному.']);
 if(due>30)w.push([`У черзі на повторення вже ${phr(due)}`,'Нових поки не додавай. Проходь по 20 на день, і за кілька днів хвіст зникне.']);
 else if(fresh()>=15&&setIds().length)w.push([`У тебе ще ${phr(fresh())} на перших сходинках`,'Краще спершу закріпи їх, а новий набір почни завтра чи післязавтра.']);
 if(hard.length)w.push([hard.length===1?'Одна фраза не дається':`Не даються: ${phr(hard.length)}`,`Не зубри далі. Напиши з кожною речення про свою роботу або принеси на урок: ${hard.slice(0,5).map(id=>`<span class="en">${esc(P.get(id).ph)}</span>`).join(', ')}.`]);
 return w.map(([a,b])=>`<div class="warn"><b>${a}</b>${b}</div>`).join('')};
function drawToday(){
 const due=dueIds(),set=setIds(),next=live().map(id=>S.it[id].due).filter(d=>d>today()).sort((a,b)=>a-b)[0];
 let h,b;
 if(due.length||set.length){h=[due.length&&`Повторити ${phrA(due.length)}`,set.length&&`вивчити ${set.length===1?'одну нову':set.length+' '+(set.length<5?'нові':'нових')}`].filter(Boolean).join(' і ');h=h[0].toUpperCase()+h.slice(1);
  b=`<button class="pri" data-act="start">Почати заняття</button>${set.length&&due.length?'<button data-act="due">Тільки повторення</button>':''}<button data-go="cards">${set.length?'Змінити набір':'Додати нові фрази'}</button>`}
 else if(live().length){h='На сьогодні все';b=`<p class="mut" style="flex-basis:100%">Наступне повторення ${next===today()+1?'завтра':'через '+pl(next-today(),'день','дні','днів')}. Можна зібрати новий набір.</p><button class="pri" data-go="cards">Обрати нові фрази</button>`}
 else{h='Збери свій перший набір';b=`<p class="mut" style="flex-basis:100%">Відкрий картку й відміть фрази, які тобі потрібні в роботі. Для початку вистачить десяти.</p><button class="pri" data-go="cards">Обрати самій</button><button data-act="auto">Зібрати 10 за мене</button>`}
 app.innerHTML=`${note?`<div class="warn"><b>Коментар від викладачки</b>${esc(note)}</div>`:''}${warns()}<section><h2 style="font-size:clamp(28px,5vw,42px)">${h}</h2><div class="row" style="margin-top:16px">${b}</div>${stairs()}</section>
 ${set.length?`<section><h2>Мій набір: ${set.length} з ${S.max}</h2><ul class="set">${set.map(id=>{const p=P.get(id);return `<li class="t${p.t}"><span><b class="en">${esc(p.ph)}</b><br><span class="sm">${esc(p.uk)}</span></span><button data-un="${esc(id)}" aria-label="Прибрати ${esc(p.ph)}">×</button></li>`}).join('')}</ul>
 <div class="row sm"><span>Скільки фраз у наборі:</span>${[10,12,15].map(n=>`<button data-max="${n}" aria-pressed="${S.max===n}" class="y">${n}</button>`).join('')}</div></section>`:''}`}

// ================= КАРТКИ
let q='',th=1,mode='sit',si=0;
const cardHtml=c=>{const n=c.c.filter(x=>S.it[x[3]]).length,s=c.c.filter(x=>S.set.includes(x[3])&&!S.it[x[3]]).length;
 return `<button class="card t${c.t}" data-card="${c.id}"><span class="en">${esc(c.h)}</span><span class="sm mut">${esc(c.ipa)}</span><span>${esc(c.uk)}</span><span class="cnt">${phr(c.c.length)}${s?`, у наборі ${s}`:''}${n?`, вчу ${n}`:''}</span></button>`};
const listHtml=()=>{const k=q.trim().toLowerCase();let cs,bs;
 if(k){cs=cards.filter(c=>[c.h,c.uk,...c.words,...c.f.map(x=>x[0]),...c.s.map(x=>x[0]),...c.c.flatMap(x=>[x[0],x[1]])].some(x=>x.toLowerCase().includes(k)));bs=bare.filter(b=>(b.w+' '+b.uk).toLowerCase().includes(k))}
 else{cs=cards.filter(c=>c.t===th);bs=bare.filter(b=>b.t===th)}
 return `${cs.length?`<div class="grid">${cs.map(cardHtml).join('')}</div>`:''}
 ${bs.length?`<section style="margin-top:32px"><h3>${k?'Слова без готових фраз':`Ще ${pl(bs.length,'слово','слова','слів')} цієї теми, поки без фраз`}</h3><p class="sm mut">Саме слово в навчання не йде. Відкрий його, додай фразу, яку справді скажеш, і вчи вже її.</p><div class="bare">${bs.map(b=>`<button class="t${b.t}" data-bare="${b.i}">${esc(b.w)}</button>`).join('')}</div></section>`:''}
 ${!cs.length&&!bs.length?'<p>Нічого не знайшлося. Спробуй інше слово, англійською чи українською.</p>':''}`};
const tray=()=>{const n=setIds().length;return n?`<div class="tray"><span>У наборі ${n} з ${S.max}</span><button class="pri" data-act="start">Почати заняття</button></div>`:''};
const sitHtml=()=>{const s=sits[si],left=s.ids.filter(i=>!S.it[i]&&!S.set.includes(i)).length;
 return `<div class="t${si+1}"><h3 style="font-size:22px">${esc(s.n)}</h3><p class="nb en" style="margin:10px 0 14px">${esc(s.p)}</p><div class="row"><button class="pri" data-all="${si}" ${left?'':'disabled'}>${left?`Взяти в набір: ${phr(left)}`:'Усі фрази вже взято'}</button><button data-talk="${si}">Сказати вголос на час</button></div><p class="full sm" role="status" style="color:var(--no);margin-top:8px"></p><div style="margin-top:8px">${s.ids.map(i=>phHtml(i,1)).join('')}</div></div>`};
const modes=()=>`<div class="row" style="margin-top:14px"><button data-mode="sit" class="md" aria-pressed="${mode==='sit'}">За ситуаціями</button><button data-mode="all" class="md" aria-pressed="${mode==='all'}">Усі картки</button></div>`;
function drawCards(){if(mode==='sit'){app.innerHTML=`<h2>Обери ситуацію, у якій тобі говорити</h2>${modes()}<div class="chips" id="chips">${sits.map((x,i)=>`<button class="t${i+1}" data-si="${i}" aria-pressed="${i===si}">${esc(x.n)}</button>`).join('')}</div><div id="list">${sitHtml()}</div><div id="tray">${tray()}</div>`;return}
 app.innerHTML=`<h2>Обери фрази, а не слова</h2>${modes()}
 <div style="margin-top:14px"><input type="search" id="q" placeholder="Знайти слово: англійською чи українською" aria-label="Пошук" value="${esc(q)}"></div>
 <div class="chips" id="chips">${names.map((n,i)=>`<button class="t${i+1}" data-th="${i+1}" aria-pressed="${!q&&th===i+1}">${n}</button>`).join('')}</div>
 <div id="list">${listHtml()}</div><div id="tray">${tray()}</div>`}
const refresh=()=>{const l=document.getElementById('list');if(l&&view==='cards'&&mode==='sit'){l.innerHTML=sitHtml();document.getElementById('tray').innerHTML=tray();document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.si===si))}
 else if(l&&view==='cards'){l.innerHTML=listHtml();document.getElementById('tray').innerHTML=tray();document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',!q&&+b.dataset.th===th))}else if(!['ses','done','talk'].includes(view))go(view)};

const phHtml=(id,link)=>{const p=P.get(id),x=S.it[id],on=S.set.includes(id)||x;
 return `<label class="ph ${on?'on':''}"><input type="checkbox" data-ph="${esc(id)}" ${on?'checked':''} ${x?'disabled':''}><span><span class="en">${esc(p.ph)}</span><br>${esc(p.uk)}<br><span class="mut en" style="font-weight:400;font-size:16px">${full(p)}</span>${x?`<br><span class="sm"><b>${x.st>5?'Пройдено всі сходинки':'Вже вчу: '+STEPS[x.st].n.toLowerCase()}</b></span>`:''}</span>${x?`<button class="lnk sm know" data-drop="${esc(id)}">Прибрати з навчання</button>`:`<button class="lnk sm know" data-know="${esc(id)}">Уже знаю, перевір мене</button>`}${link&&p.card?`<button class="lnk sm know" data-card="${p.card.id}">Картка слова <span class="en">${esc(p.card.h)}</span></button>`:''}</label>`};
const ownForm=(w,t)=>`<form class="own" data-own="${esc(w)}" data-t="${t}"><h3>Додати свою фразу</h3><label>Фраза зі словом <b class="en">${esc(w)}</b><input type="text" id="o1" autocomplete="off" required></label><label>Переклад українською<input type="text" id="o2" autocomplete="off" required></label><label>Речення з цією фразою, краще про твою роботу<input type="text" id="o3" autocomplete="off" required></label><p id="oerr" role="alert" style="color:var(--no)"></p><button class="pri" style="justify-self:start">Додати в набір</button></form>`;
let cur=null;const again=()=>dlg.open?cur():refresh();
function openCard(id){const c=C.get(id);cur=()=>openCard(id);
 const own=S.own.filter(o=>o.w===c.h).map(o=>o.id);
 dlg.innerHTML=`<div class="t${c.t}"><div class="dh"><div><div class="en">${esc(c.h)}</div><div>${esc(c.ipa)}, ${esc(c.pos)}</div><div><b>${esc(c.uk)}</b></div></div><button data-act="close" aria-label="Закрити">×</button></div><div class="db">
 <p>${esc(c.en)}</p>${c.n?`<p class="nb">${esc(c.n)}</p>`:''}
 <div><h3>Познач фрази, які вчитимеш</h3><p class="full sm" role="status" style="color:var(--no)"></p>${[...c.c.map(x=>x[3]),...own].map(i=>phHtml(i)).join('')}</div>
 ${c.f.length?`<div><h3>Сім'я слова</h3><dl>${c.f.map(f=>`<dt>${esc(f[0])}</dt><dd>${esc(f[3])} <span class="mut sm">${esc(f[1])} ${esc(f[2])}</span></dd>`).join('')}</dl></div>`:''}
 ${c.s.length?`<div><h3>Близькі слова: у чому різниця</h3><dl>${c.s.map(f=>`<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl></div>`:''}
 ${c.words.length>1?`<p class="sm mut">Сюди зібрано ${pl(c.words.length,'окрему картку','окремі картки','окремих карток')} з колоди: ${c.words.map(esc).join(', ')}.</p>`:''}
 ${ownForm(c.h,c.t)}</div></div>`;if(!dlg.open)dlg.showModal()}
function openBare(i){const b=bare.find(x=>x.i===i);cur=()=>openBare(i);const own=S.own.filter(o=>o.w===b.w).map(o=>o.id);
 dlg.innerHTML=`<div class="t${b.t}"><div class="dh"><div><div class="en">${esc(b.forms||b.w)}</div><div>${esc(b.ipa)}</div><div><b>${esc(b.uk)}</b></div></div><button data-act="close" aria-label="Закрити">×</button></div><div class="db"><p class="full" role="status" style="color:var(--no)"></p>${own.map(i=>phHtml(i)).join('')}${ownForm(b.w,b.t)}<p class="sm mut">Де взяти фразу: з тікета, зі Slack, з уроку або зі словника колокацій. Якщо не впевнена, покажи на уроці.</p></div></div>`;if(!dlg.open)dlg.showModal()}

// ================= ЗАНЯТТЯ
let Q=[],qi=0,done=0,T=null,res={};
const kindOf={0:'meet',1:'gap',2:'pick',3:'full',4:'ctx',5:'make'};
function build(ids){const out=[],extra=new Map(),mk=new Map();
 for(const id of shuf(ids)){const st=Math.min(S.it[id].st,5),p=P.get(id);
  if(st===5){const k=p.card?p.card.id:id;mk.has(k)?mk.get(k).ids.push(id):mk.set(k,{k:'make',ids:[id],card:p.card})}
  else{out.push({k:kindOf[st],id});if(p.card&&st===3&&p.card.w)extra.set('w'+p.card.id,{k:'word',card:p.card});if(p.card&&st===4)extra.set('e'+p.card.id,{k:'err',card:p.card})}}
 // від простішого до складнішого: згадати → зрозуміти → застосувати → проаналізувати → створити
 const ord=['gap','pick','full','word','ctx','err','make'];
 return[...out,...extra.values(),...mk.values()].sort((a,b)=>ord.indexOf(a.k)-ord.indexOf(b.k))}
function start(withNew){const due=dueIds().slice(0,30),old=due.filter(id=>S.it[id].st>0),nw=[...due.filter(id=>S.it[id].st===0)];
 if(withNew){for(const id of setIds()){S.it[id]={st:0,due:today(),bad:0,u:Date.now()};nw.push(id)}S.set=[];save()}
 Q=build(old);
 for(let i=0;i<nw.length;i+=3){const g=nw.slice(i,i+3);g.forEach(id=>Q.push({k:'meet',id}));shuf(g).forEach(id=>Q.push({k:'gap',id,first:1}))}
 if(!Q.length)return go('today');qi=0;res={ok:0,help:0,no:0};view='ses';nav();next()}
const LV={meet:['Знайомлюсь',1],gap:['Згадую',2],pick:['Розумію',3],full:['Застосовую',4],word:["Застосовую: сім'я слова",4],ctx:['Аналізую контекст',5],err:['Аналізую помилку',5],make:['Створюю',6]};
function next(){if(qi>=Q.length)return fin();const t=T={...Q[qi],tries:0,hint:0,src:Q[qi]},p=t.id&&P.get(t.id),[ln,lc]=LV[t.k];let b='';
 if(p)t.s=p.ss[(t.first?0:t.again?(t.rep||0)+1:VAR[t.k]||0)%p.ss.length];
 const inp=(ph,v='')=>`<form id="ans"><input type="text" id="inp" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${ph}" placeholder="${ph}" value="${esc(v)}"><div class="row" style="margin-top:12px"><button class="pri">Перевірити</button>${t.k!=='err'?'<button type="button" data-act="hint">Підказка</button>':''}<button type="button" data-act="show">Показати відповідь</button></div></form><div id="fb" aria-live="polite"></div>`;
 if(t.k==='meet')b=`<p>Прочитай речення вголос. Що може означати виділена фраза?</p><p class="sent">${full(p,t.s)}</p><div id="fb" aria-live="polite"><button class="pri" data-act="reveal">Показати значення</button></div>`;
 if(t.k==='gap')b=`<p>${t.again?'Ще раз. ':''}Встав фразу в речення. Зміни форму, якщо треба.</p><p class="cue">${esc(p.uk)}</p><p class="sent">${gapd(p,t.s)}</p>${inp('Твоя відповідь')}`;
 if(t.k==='ctx')b=`<p>${thin(p,t.s)?'Яка фраза тут пропущена?':'Перекладу немає. Здогадайся з контексту, яка фраза з твоїх тут пропущена.'}</p>${thin(p,t.s)?`<p class="cue">${esc(p.uk)}</p>`:''}<p class="sent">${gapd(p,t.s)}</p>${inp('Твоя відповідь')}`;
 if(t.k==='full')b=`<p>Скажи англійською всю фразу. Речення цього разу немає.</p><p class="cue sent">${esc(p.uk)}</p>${inp('Фраза англійською')}`;
 if(t.k==='pick'){const lo=s=>/^(I\b|I')/.test(s)?s:s[0].toLowerCase()+s.slice(1),sib=p.card?p.card.c.map(x=>x[3]):[],oth=[...P.values()].filter(x=>x.t===p.t&&!sib.includes(x.id)&&x.id!==p.id).map(x=>x.id);
  const op=[];for(const id of[...shuf(sib.filter(x=>x!==p.id)),...shuf(oth)]){const f=lo(form(P.get(id)));if(f!==lo(form(p,t.s))&&!op.some(o=>o[1]===f))op.push([id,f]);if(op.length===3)break}
  t.good=p.id;b=`<p>Яка фраза підходить за змістом?</p>${thin(p,t.s)?`<p class="cue">${esc(p.uk)}</p>`:''}<p class="sent">${gapd(p,t.s)}</p><div class="opts">${shuf([...op,[p.id,lo(form(p,t.s))]]).map(o=>`<button data-opt="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`}
 if(t.k==='word')b=`<p>Утвори від слова <b class="en">${esc(t.card.w[1])}</b> потрібну форму.</p><p class="sent">${esc(t.card.w[0]).replace(/\{.+?\}/,'<span class="gap" aria-label="пропуск"></span>')}</p>${inp('Одне слово')}`;
 if(t.k==='err')b=`<p>У цьому реченні є типова помилка. Знайди її й виправ.</p><p class="sent">${esc(t.card.e[0])}</p>${inp('Виправлене речення',t.card.e[0])}`;
 if(t.k==='make'){const c=t.card;b=`<p class="cue">${c?esc(c.p):'Розкажи про свою роботу так, щоб ця фраза була до речі.'}</p><p>Спершу скажи вголос, потім запиши 2–4 речення. Використай ${t.ids.length>1?'ці фрази':'цю фразу'}:</p><div class="use" id="use">${t.ids.map(id=>`<span data-u="${esc(id)}">${esc(P.get(id).ph)}</span>`).join('')}</div><textarea id="mk" rows="5" aria-label="Твій текст"></textarea>
  <div class="self"><p>Наскільки впевнено це прозвучало?</p>${t.ids.map(id=>`<div><span class="en">${esc(P.get(id).ph)}</span><span class="row"><button data-self="ok" data-id="${esc(id)}" class="y" aria-pressed="false">Впевнено</button><button data-self="no" data-id="${esc(id)}" class="n" aria-pressed="false">Ще важко</button></span></div>`).join('')}</div><p id="merr" role="alert" style="color:var(--no)"></p><div class="row"><button class="pri" data-act="made">Зберегти текст</button></div>`;t.self={}}
 const th=p?p.t:t.card?t.card.t:P.get(t.ids[0]).t;
 app.innerHTML=`<div class="ses"><div class="row" style="justify-content:space-between"><span class="mut">${qi+1} з ${Q.length}</span><button class="lnk" data-act="quit">Завершити зараз</button></div><div class="bar"><i style="width:${qi/Q.length*100}%"></i></div><div class="task t${th}"><p class="lvl">${ln}</p>${b}</div></div>`;
 scrollTo(0,0);const i=document.getElementById('inp');if(i)i.focus({preventScroll:true})}
const goods=()=>T.k==='word'?[T.card.w[0].match(/\{(.+?)\}/)[1]]:T.k==='err'?T.card.e[1]:T.k==='full'?[P.get(T.id).ph,...P.get(T.id).ss.map(s=>form(P.get(T.id),s))]:[form(P.get(T.id),T.s)];
// після відповіді — повна картка: значення, нюанс, сусідні фрази
const after=()=>{if(T.k==='word'){const c=T.card;return `<p class="en">${esc(c.w[0]).replace(/\{(.+?)\}/,'<b>$1</b>')}</p><p class="sm">${c.f.map(f=>`<b class="en">${esc(f[0])}</b> ${esc(f[3])}`).join('; ')}</p>`}
 if(T.k==='err')return `<p class="en"><b>${esc(T.card.e[1][0])}</b></p><p>${esc(T.card.e[2])}</p>`;
 const p=P.get(T.id),c=p.card,o=c?c.c.filter(x=>x[3]!==p.id).slice(0,3):[];
 return `<p><b class="en">${esc(p.ph)}</b>: ${esc(p.uk)}</p><p class="en">${full(p,T.s)}</p>${c&&c.n?`<p class="sm">${esc(c.n)}</p>`:''}${o.length?`<p class="sm mut">Поруч живуть: ${o.map(x=>`<span class="en">${esc(x[0])}</span>`).join(', ')}</p>`:''}`};
function settle(r,msg){T.r=r;T.old=T.id&&S.it[T.id]?{...S.it[T.id]}:null;
 if(T.id&&!T.again)move(T.id,r);
 res[r]++;
 if(r==='no'&&(T.src.rep||0)<2)T.pushed=Q.push({k:T.id?'gap':T.k,id:T.id,card:T.card,again:1,rep:(T.src.rep||0)+1});
 const f=document.getElementById('ans');if(f)f.remove();
 document.getElementById('fb').innerHTML=`<div class="fb ${r==='ok'?'ok':r==='no'?'no':'mid'}"><b class="v">${msg}</b>${after()}</div><div class="row" style="margin-top:12px"><button class="pri" id="nx" data-act="next">Далі</button>${r!=='ok'&&T.k!=='pick'?'<button data-act="mine">Моя відповідь теж правильна</button>':''}</div>`;
 document.getElementById('nx').focus()}
const say=(m)=>{document.getElementById('fb').innerHTML=`<div class="fb mid" style="margin-top:12px">${m}</div>`};
function submit(){const v=document.getElementById('inp').value;if(!v.trim())return say('Напиши хоч здогадку. Спроба згадати теж тренує пам’ять.');
 if(T.k==='err'&&norm(v)===norm(T.card.e[0])&&v.trim()===T.card.e[0])return say('Речення поки без змін. Поглянь на прийменник, форму дієслова й артикль.');
 const r=check(v,goods(),T.id&&T.k!=='full'?P.get(T.id).ph:'');
 if(r==='ok')return settle(T.tries||T.hint?'help':'ok',T.tries||T.hint?'Правильно, але з підказкою. Побачимось завтра.':'Правильно');
 if(r==='form')return say('Фраза правильна. Тепер постав її у форму, яка потрібна цьому реченню.');
 if(T.k!=='err'&&r==='art'&&!T.soft){T.soft=1;return say('Майже. Перевір артикль або присвійне слово (a, the, my, our).')}
 if(T.k!=='err'&&r==='typo'&&!T.soft){T.soft=1;return say('Майже. Одна літера не на місці.')}
 T.tries++;if(T.tries>1)return settle('no','Поки ні. Ось як треба:');
 say(T.k==='err'?'Ще не те. Спробуй ще раз або відкрий відповідь.':'Не зовсім. Спробуй ще раз, можна взяти підказку.')}
function hint(){T.hint++;const g=goods()[0].split(' ');
 say(T.hint===1?`${g.length>1?pl(g.length,'слово','слова','слів')+': ':''}<span class="en">${g.map(w=>esc(w[0])+'…').join(' ')}</span>`:`<span class="en">${g.map(w=>w.length<4?esc(w):esc(w.slice(0,Math.ceil(w.length/2)))+'…').join(' ')}</span>`);document.getElementById('inp').focus()}
const stem=w=>w.length>5?w.slice(0,w.length-2).replace(/i?e?$/,''):w.length>3?w.slice(0,3):w;
const SK=new Set('a an the my our your his her their to of in on for with at someone something doing do be is are'.split(' '));
const used=(id,txt)=>{const x=' '+norm(txt);return[P.get(id).ph,...P.get(id).ss.map(s=>form(P.get(id),s))].some(f=>{const w=norm(f).split(' ').filter(y=>!SK.has(y));return w.length&&w.every(y=>x.includes(' '+stem(y)))})};
function made(){const txt=document.getElementById('mk').value.trim(),e=document.getElementById('merr');
 if(txt.split(/\s+/).filter(Boolean).length<8)return e.textContent='Напиши хоча б одне-два повні речення.';
 if(T.ids.some(i=>!T.self[i]))return e.textContent='Оціни кожну фразу: впевнено чи ще важко.';
 const miss=T.ids.filter(i=>T.self[i]==='ok'&&!used(i,txt));if(miss.length&&!T.asked){T.asked=1;return e.textContent=`Не бачу в тексті: ${miss.map(i=>P.get(i).ph).join(', ')}. Додай або натисни «Зберегти текст» ще раз, якщо фраза є в іншій формі.`}
 S.texts.unshift({d:today(),q:T.card?T.card.p:'',ph:T.ids.map(i=>P.get(i).ph),x:txt});T.ids.forEach(i=>{const r=T.self[i];move(i,r);res[r]++});save();qi++;next()}
function fin(){view='done';const tot=res.ok+res.help+res.no;app.innerHTML=`<div class="ses"><h2 style="font-size:36px">Заняття завершено</h2><p style="margin:14px 0">${tot?`Самостійно: ${res.ok} з ${tot}. З підказкою: ${res.help}. Повернуться завтра на нижчу сходинку: ${res.no}.`:''}</p>${stairs()}<div class="row"><button class="pri" data-go="today">На головну</button><button data-go="stats">Переглянути прогрес</button></div></div>`;scrollTo(0,0)}

// ================= ГОВОРІННЯ НА ЧАС: та сама розповідь за 2, 1,5 і 1 хвилину
const RND=[120,90,60];let tk=null;
const mmss=n=>`${n/60|0}:${String(n%60).padStart(2,'0')}`;
function talk(i){clearInterval(tk&&tk.iv);tk={i,r:0,left:RND[0],iv:0};view='talk';nav();drawTalk();scrollTo(0,0)}
function drawTalk(){const s=sits[tk.i],end=tk.r>2;app.innerHTML=`<div class="ses"><div class="row" style="justify-content:space-between"><span class="mut">${end?'Готово':`Раунд ${tk.r+1} з 3`}</span><button class="lnk" data-go="cards">Назад до ситуації</button></div><div class="task t${tk.i+1}" style="margin-top:14px"><p class="cue">${esc(s.p)}</p>
 ${end?`<p>Які фрази прозвучали самі, без підглядання? Познач їх.</p><div class="row">${s.ids.map(id=>`<button data-said="${esc(id)}" class="y en" aria-pressed="false">${esc(P.get(id).ph)}</button>`).join('')}</div><div><button class="pri" data-act="tksave">Зберегти</button></div>`
 :`<p>${['Розкажи все, що хочеш. Можна підглядати у фрази.','Та сама розповідь, але коротше. Фрази вже сховані.','Ще раз, за одну хвилину. Лиши головне й говори без пауз.'][tk.r]}</p>${tk.r?'':`<div class="use">${s.ids.map(id=>`<span>${esc(P.get(id).ph)}</span>`).join('')}</div>`}<p class="en" id="clk" role="timer" style="font-size:64px;line-height:1;font-weight:700">${mmss(tk.left)}</p><div class="row"><button class="pri" data-act="tkgo">${tk.iv?'Закінчила раніше':'Почати говорити'}</button></div>`}</div></div>`}
const tkNext=()=>{clearInterval(tk.iv);tk.iv=0;tk.r++;tk.left=RND[tk.r]||0;if(view==='talk')drawTalk()};
const tkGo=()=>{if(tk.iv)return tkNext();const t0=Date.now(),n=tk.left;tk.iv=setInterval(()=>{if(view!=='talk')return clearInterval(tk.iv);tk.left=Math.max(0,n-Math.round((Date.now()-t0)/1000));const c=document.getElementById('clk');if(c)c.textContent=mmss(tk.left);if(!tk.left)tkNext()},250);drawTalk()};

// ================= ПРОГРЕС
const dstr=d=>new Date(d*864e5).toLocaleDateString('uk',{day:'numeric',month:'long',timeZone:'UTC'});
const hardIds=()=>live().filter(id=>S.it[id].bad>0).sort((a,b)=>S.it[b].bad-S.it[a].bad).slice(0,12);
const report=()=>{const n=Array(7).fill(0);live().forEach(id=>n[S.it[id].st]++);return[`Звіт за ${dstr(today())}`,`Фраз у роботі: ${live().length}`,...STEPS.map((s,i)=>`${s.n}: ${n[i]}`),`Пройдено всі сходинки: ${n[6]}`,'','Важкі фрази:',...hardIds().map(id=>`- ${P.get(id).ph} (помилок: ${S.it[id].bad})`),'','Тексти:',...S.texts.slice(0,10).map(t=>`${dstr(t.d)}. ${t.q}\nФрази: ${t.ph.join(', ')}\n${t.x}\n`)].join('\n')};
function drawStats(){const w=[...Array(7).keys()].map(i=>live().filter(id=>i?S.it[id].due===today()+i:S.it[id].due<=today()).length),m=Math.max(1,...w),h=hardIds();
 const l7=[...Array(7).keys()].map(i=>S.log[today()-i]||[0,0]).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]);
 app.innerHTML=`<section><h2>${live().length?`У роботі ${phr(live().length)}`:'Тут з’явиться твій прогрес'}</h2>${l7[0]?`<p>За останні 7 днів: ${pl(l7[0],'відповідь','відповіді','відповідей')}, самостійно ${Math.round(l7[1]/l7[0]*100)}%.</p>`:''}${stairs()}</section>
 <section><h2>Повторення на тиждень</h2><div class="week">${w.map((n,i)=>`<div><b>${n||''}</b><i style="height:${n/m*90}px"></i><span class="sm">${i?new Date((today()+i)*864e5).toLocaleDateString('uk',{weekday:'short',timeZone:'UTC'}):'зараз'}</span></div>`).join('')}</div></section>
 ${h.length?`<section><h2>Фрази, які найважче даються</h2><table><thead><tr><th>Фраза</th><th>Переклад</th><th>Помилок</th></tr></thead><tbody>${h.map(id=>`<tr><td class="en">${esc(P.get(id).ph)}</td><td>${esc(P.get(id).uk)}</td><td>${S.it[id].bad}</td></tr>`).join('')}</tbody></table></section>`:''}
 ${S.talk.length?`<section><h2>Говоріння на час</h2>${S.talk.map(t=>`<div class="txt"><span class="sm mut">${dstr(t.d)}. ${esc(t.n)}</span>\nПрозвучали: <span class="en">${t.ph.map(esc).join(', ')||'поки жодна'}</span></div>`).join('')}</section>`:''}
 ${S.texts.length?`<section><h2>Мої тексти</h2>${S.texts.map(t=>`<div class="txt"><span class="sm mut">${dstr(t.d)}. ${esc(t.q)}</span>\n${esc(t.x)}</div>`).join('')}</section>`:''}
 <section><h2>Поділитися і зберегти</h2><p class="mut" style="margin:6px 0 12px">${CODE?'Прогрес зберігається в базі. На іншому пристрої просто відкрий своє особисте посилання.':'Прогрес живе в цьому браузері. Щоб перейти на інший пристрій, скопіюй код тут і встав його там.'}</p><div class="row"><button data-act="rep">Скопіювати звіт для викладача</button>${CODE?'':'<button data-act="exp">Скопіювати код прогресу</button>'}</div><p id="cp" role="status" class="sm" style="margin:8px 0"></p>${CODE?'':'<label>Код з іншого пристрою<input type="text" id="imp" autocomplete="off"></label><div class="row" style="margin-top:8px"><button data-act="imp">Відновити прогрес</button></div>'}</section>`}
const copy=async(t,ok)=>{const o=document.getElementById('cp');try{await navigator.clipboard.writeText(t);o.textContent=ok}catch{o.innerHTML='Скопіюй текст звідси вручну:<textarea rows="5" readonly></textarea>';o.querySelector('textarea').value=t;o.querySelector('textarea').select()}};

const nav=()=>document.querySelectorAll('nav button').forEach(b=>b.dataset.go===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
function go(v){view=v;nav();({today:drawToday,cards:drawCards,stats:drawStats}[v]||drawToday)()}

document.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===dlg)return dlg.close();if(!b)return;const d=b.dataset,a=d.act;
 if(d.go){go(d.go);scrollTo(0,0)}
 else if(d.th){th=+d.th;q='';document.getElementById('q').value='';refresh()}
 else if(d.card){e.preventDefault();openCard(d.card)}
 else if(d.mode){mode=d.mode;drawCards()}
 else if(d.si){si=+d.si;refresh()}
 else if(d.all){const s=sits[+d.all];let miss=0;for(const id of s.ids)if(!S.it[id]&&!S.set.includes(id)&&!toggle(id))miss++;refresh();if(miss)app.querySelector('.full').textContent=`У набір не вмістилося: ${phr(miss)}. Спершу вивчи ті, що вже в наборі.`}
 else if(d.talk)talk(+d.talk);
 else if(d.said){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')}
 else if(d.bare)openBare(+d.bare);
 else if(d.un){toggle(d.un);go('today')}
 else if(d.max){S.max=+d.max;save();go('today')}
 else if(d.know){e.preventDefault();S.set=S.set.filter(x=>x!==d.know);S.it[d.know]={st:3,due:today(),bad:0,u:Date.now()};save();again()}
 else if(d.drop){e.preventDefault();delete S.it[d.drop];S.del[d.drop]=Date.now();save();again()}
 else if(d.opt){if(T.r)return;if(d.opt===T.good){b.classList.add('good');document.querySelectorAll('[data-opt]').forEach(x=>x.disabled=true);settle(T.tries?'help':'ok',T.tries?'Правильно з другої спроби. Побачимось завтра.':'Правильно')}
  else{b.classList.add('bad');b.disabled=true;if(++T.tries>1){document.querySelectorAll('[data-opt]').forEach(x=>{x.disabled=true;if(x.dataset.opt===T.good)x.classList.add('good')});settle('no','Поки ні. Ось як треба:')}else say(`Ця фраза означає «${esc(P.get(d.opt).uk)}». Спробуй іншу.`)}}
 else if(d.self){T.self[d.id]=d.self;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
 else if(a==='close')dlg.close();
 else if(a==='start'){start(true)}
 else if(a==='due')start(false);
 else if(a==='auto'){S.set=[...sits[0].ids];save();go('today')}
 else if(a==='reveal'){const p=P.get(T.id),c=p.card;document.getElementById('fb').innerHTML=`<div class="fb"><b class="en" style="font-size:21px">${esc(p.ph)}</b><p class="cue">${esc(p.uk)}</p>${c?`<p class="sm"><b class="en">${esc(c.h)}</b> ${esc(c.ipa)}: ${esc(c.uk)}</p>${c.n?`<p class="sm">${esc(c.n)}</p>`:''}`:''}</div><p style="margin:12px 0">Скажи фразу вголос двічі. За хвилину треба буде її згадати.</p><button class="pri" id="nx" data-act="next">Далі</button>`;document.getElementById('nx').focus()}
 else if(a==='next'){qi++;next()}
 else if(a==='hint')hint();
 else if(a==='show')settle('no','Ось правильна відповідь:');
 else if(a==='mine'){res[T.r]--;res.ok++;if(T.pushed)Q.pop();if(T.id&&T.old&&!T.again){S.it[T.id]=T.old;const l=S.log[today()];l[0]--;move(T.id,'ok')}qi++;next()}
 else if(a==='made')made();
 else if(a==='tkgo')tkGo();
 else if(a==='tksave'){S.talk.unshift({d:today(),n:sits[tk.i].n,ph:[...document.querySelectorAll('[data-said][aria-pressed=true]')].map(x=>P.get(x.dataset.said).ph)});save();go('stats');scrollTo(0,0)}
 else if(a==='quit')fin();
 else if(a==='rep')copy(report(),'Звіт скопійовано. Встав його в повідомлення.');
 else if(a==='exp')copy(JSON.stringify(S),'Код скопійовано.');
 else if(a==='imp'){const o=document.getElementById('cp');try{const x=JSON.parse(document.getElementById('imp').value);if(!valid(x))throw 0;S={...EMPTY(),...x};S.own.forEach(addOwn);save();go('stats');document.getElementById('cp').textContent='Прогрес відновлено.'}catch{o.textContent='Код не читається. Скопіюй його ще раз повністю.'}}
});
document.addEventListener('change',e=>{const id=e.target.dataset.ph;if(!id)return;const msg=(e.target.closest('dialog')||app).querySelector('.full');if(!toggle(id)){e.target.checked=false;msg.textContent=`У наборі вже ${S.max}. Спершу вивчи ці або прибери якусь фразу.`;return}e.target.closest('.ph').classList.toggle('on',e.target.checked);msg.textContent='';if(!dlg.open){document.getElementById('tray').innerHTML=tray()}});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;refresh()}
 if(e.target.id==='mk')document.querySelectorAll('[data-u]').forEach(x=>x.classList.toggle('in1',used(x.dataset.u,e.target.value)))});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.id==='ans')return submit();
 if(f.dataset.own){const [a,b,s]=['o1','o2','o3'].map(i=>document.getElementById(i).value.trim().replace(/[\[\]]/g,'')),er=document.getElementById('oerr');
  if(!a||!b||!s)return er.textContent='Заповни всі три поля.';
  if(a.split(/\s+/).length<2)return er.textContent='Потрібна саме фраза: хоча б два слова разом.';
  const i=s.toLowerCase().indexOf(a.toLowerCase());if(i<0)return er.textContent='Речення має містити фразу точно так, як вона написана вище.';
  if(setIds().length>=S.max)return er.textContent=`У наборі вже ${S.max}. Спершу вивчи ці.`;
  const o={id:'own.'+Date.now(),w:f.dataset.own,t:+f.dataset.t,ph:a,uk:b,s:s.slice(0,i)+'['+s.slice(i,i+a.length)+']'+s.slice(i+a.length)};S.own.push(o);addOwn(o);S.set.push(o.id);save();cur()}});
dlg.addEventListener('close',refresh);
go('today');
pull();
}
