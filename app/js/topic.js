import {theoryAdmin} from './theory-admin.js';
import {h,raw,esc,mount} from './ui.js?v=202611091430';
import {course} from './catalog.js';
import {ready,math} from '../../sim/tex.js?v=202611091430';

const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const fmt=s=>raw(String(s).replaceAll('T = 2π√(l/g)','$T=2π√{l/g}$').replaceAll('π√{l/g}',String.raw`\pi\sqrt{l/g}`).split(/(\$[^$]+\$)/g).map(v=>v.startsWith('$')&&v.endsWith('$')&&v.length>2&&window.katex?math(v.slice(1,-1)):esc(v).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')).join(''));
const get=async name=>{
 const resp=await fetch('../study/'+name+'.json');
 if(!resp.ok)throw Error('Не удалось открыть конспект');
 return resp.json();
};
const state=p=>!p?'Не начато':p.next<=Date.now()?'Пора повторить':!p.done?'В процессе':'Повторено · '+date(p.done);
const linksNav=h`<div class="tl-nav"><a href="#/theory">Все темы</a><a href="#/theory/gallery">Иллюстрации</a><a href="#/theory/sim">Песочница</a></div>`;
const topicURL=(slug,tab='notes')=>'#/theory/topic/'+slug+'/'+tab;
export function isLesson(name,params,ctx){
 if(!['student','tutor'].includes(ctx.me.role))return false;
 return name==='theory'&&(!params[0]||params[0]==='topic')||name==='courses'&&params[0]==='editor'&&ctx.me.role==='tutor'||name==='program'&&course.some(w=>w.id===params[0])&&['02','07'].includes(params[1]);
}
export async function lesson(view,params,ctx){

 const tutor=ctx.me.role==='tutor',api=ctx.api,sid=ctx.studentId;
 const [list,links]=await Promise.all([get('index'),api.select('mc11_links')]);
 const frame=body=>mount(view,h`<div class="tl">${body}</div>`);
 if(params[0]==='editor'&&tutor)return theoryAdmin(view,api,list,links);
 if(!tutor&&!sid)return frame(h`<p>Кабинет пока не подключён.</p>`);
 const available=n=>tutor||links.some(l=>l.slug===list.find(t=>t.n===n)?.slug);
 const unpack=r=>({i:r.card,level:r.stage,done:r.done_at?Date.parse(r.done_at):null,next:r.next_at?Date.parse(r.next_at):undefined});
 const records=tutor?[]:await api.select('mc11_progress',{eq:{student_id:sid}});
 const progress=Object.fromEntries(records.map(r=>[r.slug,unpack(r)]));
 const jump=x=>location.hash=x;
 if(!params[0]){
  const count=list.filter(t=>available(t.n)&&progress[t.slug]?.done).length;
  const next=list.filter(t=>available(t.n)&&progress[t.slug]?.next<=Date.now());
  frame(h`<div class="dirhero"><small>ФИЗИКА　/　ТЕОРИЯ</small><h1>Темы по физике</h1>${tutor?h`<a class="btn btn-soft" href="#/courses/editor">Настроить программу →</a>`:h`<p>Повторено ${count} из ${list.length} тем</p><progress value="${count}" max="${list.length}"></progress>`}<div class="diratom"><i></i><i></i><i></i></div></div>${linksNav}
  ${next.length?h`<a class="card" href="${topicURL(next[0].slug,'cards')}">Сегодня на повторение · ${next.length} →</a>`:''}
  ${[...new Set(list.map(t=>t.section))].map(sec=>h`<h2>${sec}</h2><div class="tl-grid">${list.filter(t=>t.section===sec).map(t=>h`<a class="card tl-tile" ${available(t.n)?h`href="${topicURL(t.slug)}"`:h`aria-disabled="true"`}><small>${String(t.n).padStart(2,'0')}　/　${t.minutes} мин · Карточек ${t.defs}</small><strong>${t.title}</strong><span>${tutor?'Просмотр →':available(t.n)?state(progress[t.slug]):'Закрыто'}</span>${!tutor&&available(t.n)&&progress[t.slug]?h`<small>${progress[t.slug].done?'Следующее повторение · '+date(progress[t.slug].next):'Карточка '+Math.min(t.defs,progress[t.slug].i+1)+' из '+t.defs}</small>`:''}</a>`)}</div>`)}<p class="muted">Прогресс сохраняется в вашем кабинете.</p>`);return;
 }
 const week=course.findIndex(w=>w.id===params[0]);

 const options=week<0?[]:list.filter(t=>links.some(l=>l.week===week+1&&l.slug===t.slug&&l.published));
 if(options.length>1)return frame(h`${linksNav}${options.map(t=>h`<a class="card" href="${topicURL(t.slug,params[1]==='07'?'cards':'notes')}">${t.title}</a>`)}`);
 const row=week<0?list.find(t=>t.slug===params[1]):options[0];
 if(!row||!available(row.n))return frame(h`${linksNav}<div class="card">Тема пока недоступна.</div>`);
 const tab=week<0?params[2]||'notes':params[1]==='07'?'cards':'notes';
 const [rows]=await Promise.all([api.select('mc11_topics',{eq:{slug:row.slug}}),ready()]);
 const t=rows[0]?.content;
 if(!t)return frame(h`<p>Тема закрыта.</p>`);
 const url=x=>topicURL(t.slug,x);
 const p=progress[t.slug]||{i:0,level:0};

 const persist=async(action='card')=>{
  if(tutor)return true;
  try{
   const result=await api.rpc('mc11_record',{sid,topic:t.slug,idx:p.i,action});
   Object.assign(p,unpack(Array.isArray(result)?result[0]:result));return true;
  }catch{
   frame(h`<div class="card">Прогресс не сохранён. Проверьте подключение и доступ к теме. <a href="#/theory">К темам</a></div>`);return false;
  }
 };
 if(!await persist('read'))return;
 const tabs=[['notes','Конспект'],['cards','Карточки'],['tasks','Задачи'],['check','Самопроверка'],['more','Глубже']];
 frame(h`${linksNav}<div class="dirhero"><small>${t.section}　/　ТЕМА ${t.n}</small><h1>${t.title}</h1><p>${tutor?'Предпросмотр без записи прогресса':state(p)} · ${t.minutes} мин</p></div>
 <nav class="tl-nav">${tabs.map(([k,v])=>h`<a class="${k===tab?'here':''}" href="${url(k)}">${v}</a>`)}</nav><div class="tl-body"></div>`);
 const body=view.querySelector('.tl-body');
 const show=x=>mount(body,x);
 const advance=(k,v)=>h`<a class="btn btn-primary" href="${url(k)}">${v} →</a>`;
 const advanced=l=>t.n===6&&['Гармоническое колебание','Энергия колебаний'].includes(l.t);
 const law=l=>h`<section class="card"><strong>${l.t}</strong><div class="tl-formula">${fmt('$'+l.tex+'$')}</div>${fmt(l.d||'')}</section>`;
 const bullets=arr=>h`<ul>${arr.map(v=>h`<li>${fmt(v)}</li>`)}</ul>`;
 if(tab==='tasks')return show(h`<section class="card"><h2>Задачи по теме</h2><p>Подборка пока не опубликована.</p><a href="#/trainer">Открыть каталог →</a></section>`);
 if(tab==='cards'){
  if(!t.defs.length)return show(h`<section class="card">Карточек пока нет. ${advance('notes','К конспекту')}</section>`);
  if(!Number.isInteger(p.i)||p.i<0||p.i>=t.defs.length)p.i=0;
  function card(open=false){
   const d=t.defs[p.i];
   show(h`<section class="card tl-flip flip164"><small>КАРТОЧКА　${p.i+1} / ${t.defs.length}</small><progress max="${t.defs.length}" value="${p.i+1}"></progress><h2>${d.t}</h2>
   ${open?h`<div>${fmt(d.d)}</div>`:h`<p>Дай определение своими словами.</p>`}<button class="btn btn-primary" id="flip">${open?'Скрыть определение':'Показать определение'}</button></section>
   <div class="tl-nav steps164"><button class="btn btn-soft" id="prev" ${p.i===0?'disabled':''}>← Назад</button><button class="btn btn-soft" id="next">${p.i+1===t.defs.length?'К самопроверке':'Дальше'} →</button></div>`);
   body.querySelector('#flip').onclick=()=>card(!open);

   async function move(delta){
    body.querySelectorAll('button').forEach(el=>el.disabled=true);
    const end=p.i+delta===t.defs.length;p.i=end?0:p.i+delta;
    if(await persist())end?jump(url('check')):card();
   }
   body.querySelector('#prev').onclick=()=>move(-1);
   body.querySelector('#next').onclick=()=>move(1);
  }
  card();return;
 }
 if(tab==='check'){
  show(h`<section class="card"><h2>Проверь себя</h2>${bullets(t.check)}</section><section class="card"><strong>${fmt(t.quiz.q)}</strong><p>Ответь самостоятельно, затем сравни с разбором.</p><button class="btn btn-primary" id="reveal">Сверить ответ</button><div id="solution"></div></section>`);
  body.querySelector('#reveal').onclick=e=>{
   e.target.remove();const solution=body.querySelector('#solution');
   mount(solution,h`<p>${fmt(t.quiz.a)}</p><div class="tl-nav"><button class="btn btn-soft" data-ok="0">Повторить завтра</button><button class="btn btn-primary" data-ok="1">Ответил верно</button></div>`);
   solution.querySelectorAll('button').forEach(btn=>btn.onclick=async()=>{
    solution.querySelectorAll('button').forEach(el=>el.disabled=true);
    const ok=btn.dataset.ok==='1';
    if(!await persist(ok?'ok':'again'))return;
    show(h`<section class="card"><h2>${tutor?'Предпросмотр завершён':ok?'Тема повторена':'Вернёмся к теме завтра'}</h2><p>${tutor?'Прогресс ученика не изменён.':'Следующее повторение · '+date(p.next)}</p><a href="#/theory">К списку тем →</a></section>`);
   });
  };return;
 }
 if(tab==='more')return show(h`${t.laws.filter(advanced).map(law)}<section class="card"><h2>Глубже в тему</h2>${bullets(t.ideas)}</section><section class="card"><h2>Источники</h2>${bullets(t.sources.map(v=>[v.t,v.n].filter(Boolean).join(' — ')))}</section>`);
 const summary=t.n===6?['Период — время одного колебания. Частота показывает число колебаний в секунду.','Амплитуда — наибольшее по модулю отклонение от положения равновесия.','Волна переносит энергию. Звук в вакууме не распространяется.']:t.summary;
 show(h`<section class="card"><h2>Главное</h2>${bullets(summary)}</section><h2>Законы и формулы</h2>${t.laws.filter(l=>!advanced(l)).map(l=>law(t.n===6&&l.t==='Период и частота'?{...l,tex:'T=t/N, \\qquad \\nu=1/T'}:l))}
 <section class="card"><h2>Типичные ошибки</h2>${bullets(t.traps)}</section>${advance('cards','Перейти к карточкам')}`);
}
