import {h,mount} from './ui.js?v=202611091430';
const exams=['ОГЭ · 9 класс','ЕГЭ · 10 класс'];
const modes=['Самостоятельный','Мини-группа','Наставничество'];
const defaults=[2500,4990,10990];
const cache='mc15-rates';
function read(){
 try{return JSON.parse(localStorage.getItem(cache))||{}}catch{return {}}
}
export function pricesPanel(view,ctx,refresh){
 if(ctx.me?.role!=='tutor')return;
 const panel=view.querySelector('[data-rates]'), saved=read();
 mount(panel,h`<details open><summary>Тарифы по физике</summary>
 <form><div class="priceFields">${exams.map((e,i)=>h`<fieldset><legend>${e}</legend>${modes.map((m,j)=>{
 const k='p'+i+j;
 return h`<label>${m}<span><input type="number" step="1" min="1" max="999999" inputmode="numeric" name="${k}" value="${saved[k]}" placeholder="${defaults[j]}" aria-label="${e} · ${m}, ₽"> ₽/мес.</span></label>`
 })}</fieldset>`)}</div><p class="muted">Укажите цену в рублях за ученика. Пустое поле возвращает исходную цену. Изменения видны только в этом браузере.</p><button class="btn btn-primary">Сохранить цены</button></form></details>`);
 const form=panel.querySelector('form');
 form.onsubmit=e=>{
 e.preventDefault();if(ctx.me?.role!=='tutor')return;
 try{localStorage.setItem(cache,JSON.stringify(Object.fromEntries(new FormData(form))))}
 catch{return refresh(false)}
 refresh(true)
 };
}
function price(d,i,j){
 const key='p'+i+j, n=Number(d[key]);
 return (Number.isInteger(n)&&n>0&&n<=999999?n:defaults[j]).toLocaleString('ru-RU')+' ₽ / месяц'
}
export function offers(d){
 const rates=read();
 return h`<section class="mc14" id="about"><div class="intro14"><div class="portrait14"><img loading="lazy" decoding="async" width="1009" height="1054" src="/mc14/ilya.webp" alt="Илья Мамчук"></div>
<div class="copy14"><div class="eyebrow14">Кто ведёт занятия</div><h2 class="title14">Илья Мамчук</h2>
<p>Привет! Я учусь на инженера и готовлю ребят к ОГЭ и ЕГЭ по физике. Люблю начинать с простого вопроса. Например, почему в лифте на старте кажется, что ты стал тяжелее?</p>
<p>На занятии рисуем схему, разбираем силы и только потом выбираем формулу. А чтобы ты мог потренироваться между встречами, я сделал эту платформу.</p>
<a href="https://t.me/mamchuck_formula" target="_blank" rel="noopener">Канал «Мамчук Формула» ↗</a></div></div></section><section class="mc14" id="format"><h2 class="title14">Тарифы <span>по физике</span></h2><div class="plans14">${exams.map((e,i)=>h`<div class="plan14"><h3>${e}</h3>${modes.map((m,j)=>h`<p>${m}<br><b>${price(rates,i,j)}</b></p>`)}<a href="/#price" target="_blank">Смотреть на сайте ↗</a></div>`)}</div></section>`
}
const tasks=[
 ['Скорость','За 12 секунд велосипедист проехал 60 м с постоянной скоростью. Найди скорость.','м/с',5,'Раздели путь на время.','60 м / 12 с = 5 м/с.'],
 ['Сила','Тело массой 3 кг движется с ускорением 2 м/с². Найди модуль равнодействующей сил.','Н',6,'Умножь массу на ускорение.','3 кг × 2 м/с² = 6 Н.'],
 ['Сила тока','Напряжение на резисторе 12 В, сопротивление 6 Ом. Найди силу тока.','А',2,'Раздели напряжение на сопротивление.','12 В / 6 Ом = 2 А.']
];
export function showcase(){
 return h`<section id="inside"><div class="kicker7">Демо · кабинет ученика</div><h2>Попробуй решить домашку</h2><p>Выбери задачу и введи ответ. Прогресс обновится сразу.</p><div data-work></div></section>`
}
export function work(root){
 const box=root.querySelector('[data-work]'),done=new Set(),miss=new Set();
 let i=0;
 function draw(message=''){
 const t=tasks[i],n=done.size;
 mount(box,h`<div class="work13"><div class="list13"><b>Домашка · ${n} из 3</b><progress value="${n}" max="3" aria-label="Выполнено задач"></progress>${tasks.map(([name],j)=>h`<button data-q="${j}" aria-pressed="${i===j}"><span>0${j+1}　${name}</span><small>${done.has(j)?'✓ Решено':miss.has(j)?'Повторить':'К решению'}</small></button>`)}</div>
 <div class="solve13"><small>ЗАДАЧА 0${i+1} / 03</small><h3>${t[1]}</h3>
 ${done.has(i)?h`<p role="status">Верно! ${t[5]}</p><button data-next>${n===3?'Пройти заново':'Следующая задача →'}</button>`:h`<form><input inputmode="decimal" maxlength="12" aria-label="Ответ в ${t[2]}" placeholder="Ответ, ${t[2]}" required><button>Проверить</button></form><p role="status">${message}</p>`}
 </div></div><div class="wins13">${['Первый импульс','Набор скорости','Замкнутая цепь'].map((title,j)=>h`<div class="${n>j?'won':''}"><b>${n>j?'✓':'○'}　${title}</b><small>${n>j?'Получено':'Реши '+(j+1)+(j?' задачи':' задачу')}</small></div>`)}</div>`);
 box.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{i=+b.dataset.q;draw()});
 const form=box.querySelector('form');
 if(form)form.onsubmit=e=>{
 e.preventDefault();const v=form.querySelector('input').value.trim().replace(',','.');
 if(!/^\d+(\.\d+)?$/.test(v)){box.querySelector('[role=status]').textContent='Введи число без единиц измерения.';return}
 if(+v===t[3]){done.add(i);draw()}else{miss.add(i);draw('Попробуй ещё раз. '+t[4]);box.querySelector('input').focus({preventScroll:true})}
 };
 else box.querySelector('[data-next]').onclick=()=>{if(n===3){done.clear();miss.clear()}i=tasks.findIndex((_,j)=>!done.has(j));draw()}
 }
 draw()
}
