import {h,mount} from './ui.js?v=202611091430';
import {course} from './catalog.js';

export async function theoryAdmin(view,api,index,links){
 const [courses,sections,modules,students,stats]=await Promise.all(
 ['courses','course_sections','course_modules','students','mc11_progress'].map(table=>api.select(table)));
 const title=id=>index.find(t=>t.slug===id)?.title||'—';
 const name=id=>students.find(s=>s.id===id)?.name||'—';
 const ordered=xs=>xs.sort((a,b)=>a.position-b.position);
 const row=m=>{
  const l=links.find(x=>x.module_id===m.id);
  return h`<section class="card"><strong>${m.title}</strong>
   <div class="tl-row" data-module="${m.id}">
   <select aria-label="Конспект"><option value="">Без конспекта</option>${index.map(t=>h`<option value="${t.slug}" ${l?.slug===t.slug?'selected':''}>${t.title}</option>`)}</select>
   <select aria-label="Неделя"><option value="">Вне программы</option>${course.map(w=>h`<option value="${w.id}" ${l?.week===+w.id?'selected':''}>${w.id} · ${w.title}</option>`)}</select>
   <label><input type="checkbox" ${l?.published?'checked':''}> Опубликовать</label>
   <a>Просмотр →</a></div></section>`;
 };
 mount(view,h`<div class="tl"><div class="dirhero"><small>ПРЕПОДАВАТЕЛЬ</small><h1>Темы курса</h1><p>Закрепите конспект за модулем. После публикации его увидят ученики с доступом к модулю.</p></div>
 <p>Если конспект используется несколько раз, он доступен через любой открытый модуль. <a href="#/courses">Курсы, группы и доступ →</a></p>
 <form>${courses.map(c=>h`<h2>${c.title}</h2>${ordered(sections.filter(s=>s.course_id===c.id)).map(s=>h`<h3>${s.title}</h3>${ordered(modules.filter(m=>m.section_id===s.id)).map(row)}`)}`)}
 ${modules.length?h`<button class="btn btn-primary">Сохранить изменения</button>`:h`<p>Сначала создайте курс, раздел и модуль во вкладке «Управление».</p>`} <output role="status"></output></form>
 <h2>Прогресс по темам</h2><input type="search" aria-label="Поиск ученика" placeholder="Имя ученика или тема">
 <div id="scores"></div></div>`);
 const f=view.querySelector('form'),dirty=new Map(),out=f.querySelector('output');
 for(const box of f.querySelectorAll('[data-module]')){
  const [topic,week]=box.querySelectorAll('select'),check=box.querySelector('input'),preview=box.querySelector('a');
  function sync(){
   preview.hidden=!topic.value;preview.href='#/theory/topic/'+topic.value+'/notes';
   check.disabled=!topic.value;if(!topic.value)check.checked=false;
  }
  sync();box.onchange=()=>{sync();dirty.set(box.dataset.module,{module_id:box.dataset.module,slug:topic.value||null,week:+week.value||null,published:check.checked});out.textContent='Изменено модулей — '+dirty.size};
 }
 f.onsubmit=async e=>{
  e.preventDefault();if(!dirty.size)return;
  const controls=f.querySelectorAll('button,select,input:not(:disabled)');
  controls.forEach(el=>el.disabled=true);
  try{await api.courseSave('mc11_links',[...dirty.values()],'module_id');dirty.clear();out.textContent='Сохранено'}
  catch{out.textContent='Не удалось сохранить. Проверьте подключение и повторите.'}
  finally{controls.forEach(el=>el.disabled=false)}
 };
 const input=view.querySelector('[type=search]');
 input.oninput=()=>{
  const rows=stats.filter(r=>(name(r.student_id)+' '+title(r.slug)).toLowerCase().includes(input.value.toLowerCase().trim()));
  mount(view.querySelector('#scores'),rows.length?h`${rows.map(r=>h`<div class="tl-row"><strong>${name(r.student_id)}</strong><span>${title(r.slug)}</span><span>${r.done_at?'Повторено '+new Date(r.done_at).toLocaleDateString('ru'):'В процессе'}</span><span>${r.next_at?'Повтор '+new Date(r.next_at).toLocaleDateString('ru'):'Нет даты'}</span></div>`)}`:h`<p>Нет записей</p>`);
 };input.oninput();
}
