import {h,mount} from './ui.js?v=202611091430';

// Public metadata only. Folder IDs must remain stable when titles change.
const topics='Механика|Тепловые явления|Электромагнетизм|Оптика';
const rows=[
'Величины и единицы|Понятия и примеры|Единицы измерения|Измерительные приборы|Свойства и явления|Определения',
'Физические соответствия|Устройства и явления|Величины и приборы|Техника и законы|Наблюдения и явления|Формулы величин',
'Объяснение явлений|'+topics,
'Работа с текстом|'+topics,
'Выбор верного утверждения|'+topics,
'Механика · базовые расчёты|Кинематика|Динамика|Импульс|Работа и энергия|Гидростатика|Масса, плотность и объём',
'Механика · применение законов|Движение по вертикали|Статика и моменты сил|Блоки|Колебания',
'Тепловые процессы|Нагревание и охлаждение|Плавление и кристаллизация|Испарение и конденсация|Топливо и КПД тепловых машин',
'Электромагнетизм|Закон Кулона|Сохранение заряда|Работа электрического поля|Ток и закон Ома|Сопротивление|Работа тока и закон Джоуля — Ленца|Электромагнитная индукция',
'Оптика и магнитное поле|Магнитная индукция|Электромагнитные волны|Отражение, преломление и зеркала|Тонкие линзы',
'Ядерная физика|Состав атома и ядра|Периодическая таблица|Ядерные реакции|Радиоактивный распад',
'Изменение величин · механика и тепло|Кинематика|Динамика|Законы сохранения|Статика и гидростатика|Колебания и механические волны|Тепловые явления',
'Изменение величин · поля и свет|Электростатика|Электромагнетизм|Оптика|Ядерная физика',
'Выбор верных утверждений|Кинематика|Динамика|Статика|Законы сохранения|Механические волны и колебания|Тепловые явления|Электромагнетизм|Электромагнитные волны|Ядерная физика|Астрофизика',
'Измерения|Погрешность|Выбор прибора|Анализ результатов',
'Исследование и опыт|'+topics,
'Эксперимент|Механика|Электричество|Оптика',
'Применение информации из текста|'+topics,
'Качественная задача|Механика|Тепловые явления и влажность|Электромагнетизм|Оптика',
'Механика|Кинематика|Динамика и импульс|Работа, энергия и КПД|Волны и колебания|Статика и гидростатика',
'Тепловые явления|Тепловой баланс|Теплота и механика|Теплота и электричество',
'Электричество|Электрические цепи|Закон Джоуля — Ленца и КПД|Сила Ампера|Перестроение цепей · дополнительно'
];
const weeks=[
['Равномерное движение','Путь, скорость и время','Графики, встреча и погоня'],
['Движение с ускорением','Разгон и торможение','Свободное падение'],
['Динамика','Законы Ньютона','Упругость и трение'],
['Законы сохранения','Импульс и столкновения','Работа и энергия'],
['Равновесие и давление','Рычаги и моменты сил','Сила Архимеда'],
['Тепловые явления','Строение вещества','Теплопередача'],
['Количество теплоты','Нагревание и графики','Тепловой баланс'],
['Фазовые переходы','Плавление и кипение','Итоговая практика']
];
const pad=n=>String(n).padStart(2,'0');
export const bank=rows.map((line,i)=>{
 const [title,...items]=line.split('|');
 return {id:i<19?pad(i+1):['20-22-m','20-22-t','20-22-e'][i-19],number:i<19?pad(i+1):'20–22',title,items};
});
export const course=weeks.map(([title,a,b],i)=>({id:pad(i+1),number:pad(i+1),title,items:['Входной тест','Видеоуроки','Практика 1 · '+a,'Домашка 1 · '+a,'Практика 2 · '+b,'Домашка 2 · '+b,'Повторение','Ключи преподавателя']}));
const clean=x=>x.toLowerCase().replaceAll('ё','е').replace(/[.\s№]+/g,' ').trim();
export function directory(view,params,ctx){
 const tutor=ctx.me.role==='tutor', plan=location.hash.startsWith('#/program');
 const base=plan?'program':'trainer', list=plan?course:bank;
 const [id,part]=params, section=list.find(x=>x.id===id);
 const visible=x=>x.items.slice(0,plan&&!tutor?7:undefined);
 const selected=section&&pad(+part)===part&&visible(section)[+part-1];
 const title=plan?'Программа курса':'Банк задач';
 const back=h`<a class="dirback" href="#/${base}">← ${title}</a>`;
 if(id&&(!section||part&&!selected||params.length>2))return mount(view,h`<div class="directory">${back}<p>Раздел недоступен</p></div>`);
 if(selected)return mount(view,h`<div class="directory">${back}<div class="dirhero"><small>${plan?'Неделя':'Задание'} ${section.number} · ${section.title}</small><h1>${selected}</h1></div><div class="card"><h2>Здесь пока пусто</h2><p class="muted">Материалы появятся после публикации.</p><a class="dirback" href="#/${base}/${id}">← К подразделам</a></div></div>`);
 mount(view,h`<div class="directory"><div class="dirhero"><small>ФИЗИКА　/　ОГЭ　·　9 КЛАСС</small><h1>${title}</h1><p>${plan?'8 недель · 16 практических занятий':'Задания 1–22 · Выберите номер и подтему'}</p><div class="diratom" aria-hidden="true"><i></i><i></i><i></i></div></div>
 <div class="dirlinks"><a href="#/trainer" class="${plan?'':'on'}">По номерам</a><a href="#/program" class="${plan?'on':''}">По неделям</a></div>
 <input type="search" aria-label="Поиск по каталогу" placeholder="${plan?'Неделя или занятие':'Номер или тема'}">
 <div class="dirgrid"></div></div>`);
 const input=view.querySelector('input'),grid=view.querySelector('.dirgrid');
 function render(){
  const q=clean(input.value);
  const cards=list.map(x=>{
   const match=clean(x.number+' '+x.title).includes(q)||x.number==='20–22'&&['20','21','22'].includes(q)||x.number!=='20–22'&&clean(Number(x.number)+' '+x.title).includes(q);
   const links=visible(x).map((v,i)=>{
    const label=x.number+' '+pad(i+1);
    if(!match&&!clean(label+' '+v).includes(q)&&!clean(label.replace(/^0/,'')+' '+v).includes(q))return null;
    return h`<a href="#/${base}/${x.id}/${pad(i+1)}"><small>${plan?pad(i+1):label.replace(' ','.')}</small><span>${v}</span>›</a>`;
   }).filter(Boolean);
   if(!links.length)return null;
   return h`<details id="d-${x.id}" ${q||x.id===id?'open':''}><summary><b>${x.number}</b><span>${x.title}</span></summary>${links}</details>`;
  }).filter(Boolean);
  mount(grid,cards.length?h`${cards}`:h`<p>Совпадений нет. Попробуйте другую тему.</p>`);
 }
 input.oninput=render;render();
 if(section)requestAnimationFrame(()=>grid.querySelector('#d-'+section.id)?.scrollIntoView({block:'center'}));
}
