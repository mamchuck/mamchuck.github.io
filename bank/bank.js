import {sections,numbers} from './sections.js';
import {h,mount} from '../app/js/ui.js?v=202611091430';
import {tasks} from './tasks.js';
const exams={oge:'ОГЭ',ege:'ЕГЭ'};
export function correct(value,key){
 const s=value.trim().replace(',','.');
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)&&Math.abs(Number(s)-key)<1e-9;
}
const memory=new Map();
export function physicsBank(view,[exam,id],ctx){
 const code=exam==='ege'?'ege':'oge', all=tasks[code];
 const key='mamchuck.166.'+(ctx?ctx.me.id+'.'+(ctx.studentId||ctx.me.role):'guest')+'.'+code;
 let state=memory.get(key)||{};
 try{state=JSON.parse(localStorage.getItem(key))||state}catch{}
 const url=(e,i)=>(ctx?'#/trainer/':'#')+e+(i?'/'+i:'');
 const active=all.find(t=>t[0]===id);
 const labels=sections[code];
 const num=active?numbers[id]:Number(id);
 const selected=Number.isInteger(num)&&num>0&&num<=labels.length?num:0;
 const pool=selected?all.filter(t=>numbers[t[0]]===selected):all;
 const solved=pool.filter(t=>state[t[0]]==='ok').length;
 const heading=selected?'№'+selected+' '+labels[selected-1]:'Все задания';
 const header=h`<div class="ex166">${Object.keys(exams).map(e=>h`<a href="${url(e)}" aria-current="${e===code?'page':'false'}">${exams[e]} · ${e==='oge'?'9':'10'} класс</a>`)}</div>`;
 const frame=body=>{
  mount(view,h`<div class="bank166">${header}<div class="layout168">
   <nav class="catalog168" aria-label="Номера заданий">
    <h2>Задания ${exams[code]} 2027</h2>
    <button class="toggle168" type="button" aria-controls="numbers168" aria-expanded="false">${selected?'Задание №'+selected:'Все задания'} · Выбрать номер</button>
    <div id="numbers168">
    ${['Все задания',...labels].map((label,i)=>{
      const count=i?all.filter(t=>numbers[t[0]]===i).length:all.length;
      return h`<a href="${url(code,i)}" aria-current="${selected===i?'page':'false'}"><span>${i?h`<b>№${i}</b> `:''}${label}</span><small aria-label="Задач: ${count}">${count}</small></a>`;
    })}
    </div>
   </nav>
   <div class="results168">${body}</div>
  </div></div>`);
  const btn=view.querySelector('.toggle168');
  const nav=view.querySelector('#numbers168');
  btn.onclick=()=>btn.setAttribute('aria-expanded',String(btn.getAttribute('aria-expanded')!=='true'));
  nav.onclick=()=>btn.setAttribute('aria-expanded','false');
  const current=nav.querySelector('a[aria-current="page"]');
  if(current&&nav.clientHeight)nav.scrollTop=Math.max(0,current.offsetTop-nav.clientHeight/3);
 };
 if(active){
  const [uid,topic,title,body,unit,answer,hint,why]=active;
  const n=all.indexOf(active),next=all.slice(n+1).concat(all.slice(0,n)).find(t=>state[t[0]]!=='ok');
  frame(h`<a class="back166" href="${url(code,selected)}">← Задание №${selected}</a>
  <article><small>${topic} · №${selected}</small><h1>${title}</h1><p>${body}</p>
  <form><label>Ответ, ${unit}<input aria-label="Ответ, ${unit}" required inputmode="decimal" autocomplete="off" maxlength="24" placeholder="Введи число"></label><button>Проверить</button></form>
  <p role="status">${state[uid]==='ok'?'Уже решено верно':''}</p>
  <details><summary>Подсказка</summary><p>${hint}</p></details>
  <details class="solution166" ${state[uid]?'':'hidden'}><summary>Разбор решения</summary><p>${why}</p></details>
  <a class="next166" href="${next?url(code,next[0]):url(code)}">${next?'Следующая нерешённая задача':'К результатам'} →</a></article>`);
  const form=view.querySelector('form');
  form.onsubmit=e=>{
   e.preventDefault();
   const value=form.querySelector('input').value;
   const msg=view.querySelector('[role=status]');
   if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value.trim())){msg.textContent='Введи только число без единиц измерения.';return}
   const ok=correct(value,answer);
   if(ok||state[uid]!=='ok')state[uid]=ok?'ok':'retry';
   memory.set(key,state);
   try{localStorage.setItem(key,JSON.stringify(state))}catch{}
   msg.textContent=ok?'Верно! Можно перейти дальше.':'Пока неверно. Проверь единицы и попробуй ещё раз.';
   view.querySelector('.solution166').hidden=false;
  };
  return;
 }
 const intro=h`<section class="summary166"><small>ФИЗИКА · ${exams[code]} 2027</small><h1>${heading}</h1>
 ${pool.length?h`<p>Решено ${solved} из ${pool.length}</p><progress aria-label="Решено задач" value="${solved}" max="${pool.length}"></progress>`:''}</section>`;
 if(!pool.length){
   frame(h`${intro}<section class="empty168"><h2>Задач пока нет</h2><p>Выбери номер с ненулевым счётчиком или открой все задания.</p><a href="${url(code)}">Все задания ${exams[code]} →</a></section>`);
   return;
 }
 frame(h`${intro}
 <div class="tools166"><input type="search" aria-label="Поиск по теме или номеру" placeholder="Номер, тема или условие">
 <select aria-label="Статус задачи"><option value="">Все задачи</option><option value="new">Новые</option><option value="retry">Работа над ошибками</option><option value="ok">Решённые</option></select></div>
 <div class="list166"></div><p class="foot166">Авторские задачи · Прогресс хранится в этом браузере.</p>
 ${code==='oge'?h`<a class="back166" href="${ctx?'#/trainer/numbers':'https://mamchuck.ru/oge/fizika/'}">${ctx?'Подтемы ОГЭ':'Дополнительные задания ОГЭ'} →</a>`:''}`);
 const input=view.querySelector('input'),status=view.querySelector('select');
 function render(){
  const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
  const q=norm(input.value);
  const number=q.match(/^№?\s*(\d+)$/);
  const list=pool.filter(t=>(!status.value||status.value===(state[t[0]]||'new'))&&(number?numbers[t[0]]===+number[1]:norm([labels[numbers[t[0]]-1],...t.slice(1,4)].join(' ')).includes(q)));
  mount(view.querySelector('.list166'),list.length?h`${list.map(t=>h`<a href="${url(code,t[0])}"><b>№${numbers[t[0]]}</b><div><small>${t[1]}</small><strong>${t[2]}</strong></div><span>${state[t[0]]==='ok'?'✓ Решено':state[t[0]]==='retry'?'Повторить':'→'}</span></a>`)}`:h`<p>Задач с такими условиями нет. Измени поиск или фильтр.</p>`);
 }
 input.oninput=render;status.onchange=render;render();
}
