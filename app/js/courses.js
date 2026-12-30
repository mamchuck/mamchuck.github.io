import {blitz} from './blitz.js';
import {h,mount,modal,toast,pageHero,fmtDT,I} from './ui.js?v=202611091430';

const byPosition=(a,b)=>a.position-b.position;
const titleOf=(rows,id)=>rows.find(x=>x.id===id)?.title||'';
const href=(path,text)=>h`<a class="btn btn-soft" href="#/${path}">${text}</a>`;
const media=(value)=>{
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||!['vk.com','vkvideo.ru'].includes(u.host)||u.username||u.password)return null;
    const match=u.pathname.match(/^\/video(-?\d+)_(\d+)$/);
    if(match)return {link:u.href};
    if(u.pathname!=='/video_ext.php'||! /^-?\d+$/.test(u.searchParams.get('oid'))||! /^\d+$/.test(u.searchParams.get('id')))return null;
    return {link:u.href,frame:u.href};
  }catch{return null;}
};
async function catalog(api){
  const [courses,sections,modules]=await Promise.all(['courses','course_sections','course_modules'].map(t=>api.select(t)));
  return {courses,sections:sections.sort(byPosition),modules:modules.sort(byPosition)};
}
async function topics(){
  try{
    const data=await (await fetch('../cards/cards.json')).json();
    return data.subjects.flatMap(s=>s.sections.flatMap(sec=>sec.topics.map(t=>({...t,subject:s.name,base:'../cards/'+s.slug+'/'+t.slug+'/'}))));
  }catch{return [];}
}
const picture=(t,n=1,thumb=true)=>t.base+(thumb?'t/':'')+String(n).padStart(2,'0')+'.jpg';
const normalize=s=>s.trim().toLowerCase().replaceAll('ё','е');
function guard(button,fn){
  button.onclick=async()=>{
    button.disabled=true;
    try{await fn();}catch(e){toast(e.message,'error');}finally{button.disabled=false;}
  };
}
export async function videoHub(view,[mid,lid],ctx){
  if(ctx.me.role!=='student')return mount(view,h`<section class="card"><h2>Видеоуроки доступны ученику</h2>${href('progress','Посмотреть прогресс')}</section>`);
  if(!ctx.studentId)return mount(view,h`<p>Курс доступен ученикам после подключения кабинета.</p>`);
  const api=ctx.api;
  const [{courses,sections,modules},allowed,library,lessons,progress]=await Promise.all([
    catalog(api),api.rpc('mc_open_modules',{}),topics(),api.select('course_lessons',{order:'position'}),
    api.select('lesson_progress',{eq:{student_id:ctx.studentId}})
  ]);
  const open=new Set(allowed);
  const complete=new Set(progress.filter(p=>p.completed).map(p=>p.lesson_id));
  const items=m=>lessons.filter(l=>l.module_id===m.id);
  const card=m=>library.find(t=>normalize(t.title)===normalize(m.title)&&normalize(t.subject)===normalize(courses.find(c=>c.id===m.course_id)?.subject||''));
  const [links,marks,index]=await Promise.all([
    api.select('mc11_links').catch(()=>[]),
    api.select('mc11_progress',{eq:{student_id:ctx.studentId}}).catch(()=>[]),
    fetch('../study/index.json').then(r=>r.json()).catch(()=>[])
  ]);
  const related=m=>open.has(m.id)?index.filter(t=>links.some(l=>l.module_id===m.id&&l.slug===t.slug&&l.published)):[];
  const mark=t=>marks.find(r=>r.slug===t.slug);
  const label=t=>{
    const r=mark(t);
    if(r?.next_at&&Date.parse(r.next_at)<=Date.now())return 'Пора повторить';
    if(r?.done_at)return 'Повторено · '+new Date(r.done_at).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
    return r?'Карточка '+Math.min(t.defs,(r.card||0)+1)+' из '+t.defs:t.defs+' карточек';
  };
  const ordered=courses.flatMap(c=>sections.filter(s=>s.course_id===c.id).flatMap(s=>modules.filter(m=>m.section_id===s.id)));
  const available=ordered.filter(m=>open.has(m.id));
  const pending=m=>items(m).find(l=>!complete.has(l.id));
  const resume=available.find(m=>pending(m)&&items(m).some(l=>complete.has(l.id)))||available.find(pending);
  const total=available.flatMap(items), passed=total.filter(l=>complete.has(l.id)).length;
  if(!mid){
    mount(view,h`<section class="study164">
      <div><small>ФИЗИКА · ВИДЕОУРОКИ</small>
      <h1>${resume?resume.title:total.length?'Открытые уроки пройдены':'Программа курса'}</h1>
      <p>${available.length} из ${ordered.length} модулей открыто</p>
      ${resume?h`<a href="#/videos/${resume.id}/${pending(resume).id}">${passed?'Продолжить':'Начать урок'} →</a>`:href('theory','К теории →')}</div>
      <div><small>Пройдено доступных уроков</small><strong>${passed} / ${total.length}</strong><progress aria-label="Пройдено уроков" value="${passed}" max="${total.length||1}"></progress></div>
    </section>
    ${courses.length?courses.map(c=>h`<section class="units164"><h2>${c.title}</h2>
    ${sections.filter(s=>s.course_id===c.id).map(s=>h`<h3>${s.title}</h3><div class="rows164">${modules.filter(m=>m.section_id===s.id).map(m=>{
      const list=items(m),done=list.filter(l=>complete.has(l.id)).length;
      const number=String(ordered.indexOf(m)+1).padStart(2,'0');
      if(!open.has(m.id))return h`<div class="locked164"><b>${number}</b><div>${m.title}</div><small><span class="mc-padlock" aria-hidden="true"></span> Закрыто</small></div>`;
      return h`<a href="#/videos/${m.id}"><b>${number}</b><div>${m.title}
        <small>${related(m).map(t=>label(t)).join(' · ')}</small></div>
        <span>${list.length?h`${done===list.length?'✓ ':''}${done} / ${list.length}<progress aria-label="Пройдено уроков" max="${list.length}" value="${done}"></progress>`:'Открыть'} </span>→</a>`;
    })}</div>`)}</section>`):h`<section class="card">Пока нет назначенных курсов.</section>`}`);return;
  }
  const m=modules.find(x=>x.id===mid);
  if(!m||!open.has(mid))return mount(view,h`<section class="card"><h2>Тема недоступна</h2>${href('videos','Все курсы')}</section>`);
  const list=items(m);
  if(lid&&!list.some(l=>l.id===lid))return mount(view,h`<section class="card"><h2>Урок недоступен</h2>${href('videos','Все курсы')}</section>`);
  const active=list.find(l=>l.id===lid)||list.find(l=>!complete.has(l.id))||list[0],v=media(active?.video_url);
  const files=await api.select('course_resources',{eq:{module_id:mid},order:'position'});
  const t=card(m),quiz=blitz[mid];
  const following=available.slice(available.indexOf(m)+1).find(pending);
  const nextModule=pending(m)||!following?null:following;
  const done=list.filter(l=>complete.has(l.id)).length;
  mount(view,h`<div>${href('videos','← Все курсы')}</div>
    ${pageHero({eyebrow:titleOf(sections,m.section_id),title:m.title,accent:'',sub:list.length?'Пройдено уроков · '+done+' из '+list.length:''})}
    <section class="card stack"><div class="mc-lesson-list">${list.map(l=>h`<a class="${active===l?'current':''}" href="#/videos/${mid}/${l.id}">${complete.has(l.id)?'✓ ':''}${l.title}</a>`)}</div>
    ${v?.frame?h`<iframe class="mc-player" src="${v.frame}" title="${active.title}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>`:''}
    ${v?h`<a href="${v.link}" class="link" target="_blank" rel="noopener noreferrer">Открыть в VK Видео ↗</a>`:h`<p class="muted">Видео пока не добавлено.</p>`}
    ${active?h`<p>${active.description}</p><button class="btn btn-primary" id="mc-complete">${complete.has(active.id)?'✓ Пройдено · снять отметку':'Отметить урок пройденным'}</button>`:''}</section>
    ${related(m).map(topic=>h`<section class="notes164 card">
      <small>ТЕОРИЯ · ${label(topic)}</small><h2>${topic.title}</h2>
      <div>${[['notes','Конспект'],['cards','Карточки'],['check','Самопроверка']].map(([key,title])=>h`<a href="#/theory/topic/${topic.slug}/${key}">${title} →</a>`)}</div></section>`)}
    ${nextModule?h`<a class="btn btn-soft" href="#/videos/${nextModule.id}">Дальше · ${nextModule.title} →</a>`:''}
    ${t?h`<section class="card mc-deck"><h2>Иллюстрации · ${t.title}</h2><img alt="Карточка по теме" src="${picture(t,1,false)}"><div><button class="btn btn-soft" id="prev" aria-label="Назад">←</button><span id="counter"></span><button class="btn btn-soft" id="next" aria-label="Вперёд">→</button></div></section>`:''}
    ${quiz?h`<section class="card stack quick8"><h2>Мини-тест · ${quiz[0]}</h2><p>${quiz[1]}</p>
    ${api.passedBlitz(mid)?h`<b>✓ Тема зачтена · 3 из 3</b><a href="#/" class="btn btn-primary">К расписанию</a>`:h`<form class="stack"><p class="hint">Для зачёта нужны три верных ответа. Попытки не ограничены.</p>
    ${quiz[2].map(([prompt,...opts],i)=>h`<fieldset><legend>${i+1}. ${prompt}</legend>${opts.slice(0,3).map((o,j)=>h`<label><input type="radio" required name="q${i}" value="${j}">${o}</label>`)}</fieldset>`)}
    <button class="btn btn-primary">Проверить ответы</button><div role="status"></div></form>`}</section>`:''}
    ${files.map(f=>h`<button class="btn btn-soft" data-resource="${f.id}">${f.title} ↗</button>`)}
    <div>${href('trainer','Практика')} ${href('homework','Домашка')}</div>`);
  const form=view.querySelector('.quick8 form');
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    const d=new FormData(form),marks=api.checkBlitz(mid,quiz[2].map((_,i)=>Number(d.get('q'+i))));
    mount(form.querySelector('[role=status]'),h`<h3>Верно ${marks.filter(Boolean).length} из 3</h3>${marks.map((ok,i)=>h`<p>${i+1}. ${ok?'Верно':'Повтори'} · ${quiz[2][i][5]}</p>`)}
    ${marks.every(Boolean)?h`<a href="#/" class="btn btn-primary">К расписанию →</a>`:h`<p>Исправь ответы и проверь ещё раз.</p>`}`);
    if(marks.every(Boolean))form.querySelectorAll('input,button').forEach(el=>el.disabled=true);
  };
  if(active)guard(view.querySelector('#mc-complete'),async()=>{
    await api.courseSave('lesson_progress',{student_id:ctx.studentId,lesson_id:active.id,completed:!complete.has(active.id)},'student_id,lesson_id');
    if(!view.isConnected)return;
    const nextLesson=list.find(l=>l.id!==active.id&&!complete.has(l.id));
    if(!complete.has(active.id)&&nextLesson)location.hash='#/videos/'+mid+'/'+nextLesson.id;
    else ctx.refresh();
  });
  if(t){
    let n=1;
    const deck=view.querySelector('.mc-deck'),prev=deck.querySelector('#prev'),next=deck.querySelector('#next');
    function show(i){n=i;deck.querySelector('img').src=picture(t,n,false);deck.querySelector('#counter').textContent=n+' / '+t.count;prev.disabled=n===1;next.disabled=n===t.count;}
    prev.onclick=()=>show(n-1);next.onclick=()=>show(n+1);show(1);
  }
  view.querySelectorAll('[data-resource]').forEach(b=>guard(b,async()=>{
    const f=files.find(x=>x.id===b.dataset.resource);
    const url=await api.courseFile(f.object_path);
    location.assign(url);
  }));
}


const input=(name,label,value='')=>h`<label class="field"><span>${label}</span><input required name="${name}" value="${value}" maxlength="140" pattern=".*\\S.*"></label>`;
const select=(name,label,rows)=>h`<label class="field"><span>${label}</span><select required name="${name}">${rows.map(r=>h`<option value="${r.id}">${r.name||r.title}</option>`)}</select></label>`;
const nextPos=rows=>Math.max(0,...rows.map(r=>r.position))+1;
export async function courseAdmin(view,[cid],ctx){
  if(ctx.me.role!=='tutor')return;
  const api=ctx.api;
  const {courses,sections,modules}=await catalog(api);
  const c=courses.find(x=>x.id===cid)||courses[0];
  const edit=(title,body,save)=>modal({title,body,onSubmit:async(d,form)=>{await save(d,form);ctx.refresh();}});
  const createCourse=()=>edit('Новый курс',h`${input('title','Название')}<input type="hidden" name="subject" value="Физика">${input('exam','Экзамен','ОГЭ')}`,async d=>{
    const row=await api.insert('courses',d);location.hash='#/courses/'+row.id;
  });
  const head=h`${pageHero({eyebrow:'Преподаватель',title:'Управление ',accent:'курсами'})}
    <div class="mc-lesson-list">${courses.map(x=>h`<a href="#/courses/${x.id}" class="${c===x?'current':''}">${x.title}</a>`)}<button class="btn btn-primary" id="new-course">+ Курс</button></div>`;
  if(!c){mount(view,head);view.querySelector('#new-course').onclick=createCourse;return;}
  const eq={course_id:c.id},rows=t=>api.select(t,{eq});
  const [students,enrolled,groups,members,access,lessons,homework,bindings,subs]=await Promise.all([
    api.select('students',{order:'name'}),rows('course_enrollments'),rows('course_groups'),rows('course_group_members'),rows('module_access'),api.select('course_lessons'),api.select('homework'),api.select('module_homework'),api.select('submissions',{notNull:['reviewed_at']})
  ]);
  const roster=students.filter(s=>enrolled.some(e=>e.student_id===s.id));
  const available=students.filter(s=>!roster.includes(s));
  const parts=sections.filter(s=>s.course_id===c.id);
  const mods=parts.flatMap(s=>modules.filter(m=>m.section_id===s.id));
  const groupOf=(g,s)=>members.some(r=>r.student_id===s&&r.group_id===g);
  function rule(m,s){
    const rules=access.filter(a=>a.module_id===m);
    const personal=rules.find(a=>a.student_id===s);
    if(personal&&!personal.automatic)return personal;
    const shared=rules.filter(a=>a.group_id&&groupOf(a.group_id,s));
    return shared.find(a=>!a.allowed)||shared[0]||rules.find(a=>!a.student_id&&!a.group_id&&!a.allowed)||personal||rules.find(a=>!a.student_id&&!a.group_id);
  }
  const action=(key,text,id='')=>h`<button class="btn btn-soft btn-sm" data-op="${key}" data-id="${id}">${text}</button>`;
  mount(view,h`${head}
    <section class="card stack"><div class="mc-heading"><h2>Доступ к темам</h2><span>${roster.length} уч.</span></div>
    <div class="mc-lesson-list">${available.length?action('enroll','+ Ученик'):''}${action('group','+ Группа')}${groups.map(g=>action('members',g.title,g.id))}
    ${mods.length?action('bulk','Массовый доступ'):''}</div>
    ${mods.length&&roster.length?h`<div class="mc-matrix"><table><thead><tr><th>Ученик</th>${mods.map(m=>h`<th>${m.title}</th>`)}</tr></thead><tbody>
    ${roster.map(s=>h`<tr><th>${s.name}</th>${mods.map(m=>{const r=rule(m.id,s.id);return h`<td><button class="btn btn-sm ${r?.allowed?'btn-primary':'btn-soft'}" data-switch="${m.id}" data-sid="${s.id}" aria-pressed="${String(!!r?.allowed)}">${r?.allowed?'Открыто':'Закрыто'}</button>
    <small>${r?.automatic?'Авто':r?.student_id?'Лично':r?.group_id?'Группа':r?'Все':''} ${r?.changed_at?fmtDT(r.changed_at):''}</small>
    ${r?.student_id?action('reset','Наследовать',r.id):''}</td>`})}</tr>`)}</tbody></table></div>`:h`<p>Добавьте учеников и темы, чтобы настроить доступ.</p>`}</section>
    <section class="card stack"><div class="mc-heading"><h2>Программа</h2>${action('section','+ Раздел')}</div>
    ${parts.map(s=>h`<div class="mc-heading"><h3>${s.title}</h3>${action('module','+ Тема',s.id)}</div>
    ${mods.filter(m=>m.section_id===s.id).map(m=>h`<div class="mc-line"><div><b>${m.title}</b><p class="muted">${m.auto_next?'Следующая тема после зачёта':'Ручное открытие следующей темы'}</p></div>
    <div class="mc-lesson-list">${action('auto',m.auto_next?'Отключить авто':'Включить авто',m.id)}${action('lesson','+ Урок',m.id)}${action('hw','Привязать ДЗ',m.id)}${action('file','+ Файл',m.id)}</div></div>
    ${lessons.filter(l=>l.module_id===m.id).sort(byPosition).map(l=>action('edit',l.title+' · Изменить',l.id))}
    ${bindings.filter(b=>b.module_id===m.id).map(b=>{const hw=homework.find(x=>x.id===b.homework_id);return h`<div class="mc-line"><span>${students.find(s=>s.id===hw?.student_id)?.name} · ${hw?.title}</span>${b.accepted?'Принято':subs.some(s=>s.homework_id===b.homework_id)?action('accept','Принять ДЗ',b.homework_id):'Ожидает проверки'}</div>`})}`)}`)}</section>`);
  view.querySelector('#new-course').onclick=createCourse;
  const saveAccess=async(mid,targets,allowed)=>{
    if(!targets.length)throw Error('Выберите учеников');
    await api.courseSave('module_access',targets.map(t=>({...eq,module_id:mid,student_id:null,group_id:null,...t,allowed,automatic:false})),'module_id,student_id,group_id');
  };
  view.querySelectorAll('[data-switch]').forEach(b=>guard(b,async()=>{await saveAccess(b.dataset.switch,[{student_id:b.dataset.sid}],b.getAttribute('aria-pressed')!=='true');if(view.isConnected)ctx.refresh();}));
  const checks=rows=>rows.map(s=>h`<label class="switch"><input type="checkbox" name="ids" value="${s.id}"><span>${s.name}</span></label>`);
  view.querySelectorAll('[data-op]').forEach(b=>guard(b,async()=>{
    const {op,id}=b.dataset,m=mods.find(x=>x.id===id);
    switch(op){
      case 'reset':await api.remove('module_access',id);return ctx.refresh();
      case 'enroll':return edit('Зачислить на курс',h`${checks(available)}`,(_,f)=>{
        const ids=new FormData(f).getAll('ids');if(!ids.length)throw Error('Выберите ученика');
        return api.insertMany('course_enrollments',ids.map(student_id=>({...eq,student_id})));
      });
      case 'group':location.hash='#/groups/'+c.id+'/new';return;
      case 'members':location.hash='#/groups/'+c.id+'/'+id;return;
      case 'bulk':return edit('Массовый доступ',h`${select('mid','Тема',mods)}${select('scope','Для кого',[{id:'selected',title:'Отмеченные ученики'},{id:'all',title:'Все на курсе, включая будущих'},...groups])}
        ${select('mode','Действие',[{id:'open',title:'Открыть'},{id:'close',title:'Закрыть'}])}<p class="hint">Личные настройки важнее групповых. Отметки ниже действуют только для выбранных учеников.</p>${checks(roster)}`,
        (d,f)=>saveAccess(d.mid,d.scope==='selected'?new FormData(f).getAll('ids').map(student_id=>({student_id})):d.scope==='all'?[{}]:[{group_id:d.scope}],d.mode==='open'));
      case 'section':return edit('Новый раздел',input('title','Название'),d=>api.insert('course_sections',{...eq,...d,position:nextPos(parts)}));
      case 'module':return edit('Новая тема',input('title','Название'),d=>api.insert('course_modules',{...eq,...d,section_id:id,position:nextPos(mods.filter(x=>x.section_id===id))}));
      case 'auto':await api.update('course_modules',id,{auto_next:!m.auto_next});return ctx.refresh();
      case 'edit':
      case 'lesson':{
        const l=op==='edit'?lessons.find(x=>x.id===id):null;
        return edit(l?'Изменить урок':'Добавить урок',h`${input('title','Название',l?.title)}
          <label class="field"><span>VK Видео · ссылка из кода встраивания</span><input type="url" name="url" value="${l?.video_url||''}" placeholder="https://vkvideo.ru/video_ext.php?…"></label>
          <p class="hint">Обычная ссылка откроется в VK. Для встроенного плеера вставьте адрес из src.</p>
          <label class="field"><span>Описание</span><textarea name="description">${l?.description}</textarea></label>`,d=>{
          if(d.url&&!media(d.url))throw Error('Проверьте ссылку VK Видео');
          const data={title:d.title,description:d.description,video_url:d.url||null};
          return l?api.update('course_lessons',id,data):api.insert('course_lessons',{...data,module_id:id,position:nextPos(lessons.filter(x=>x.module_id===id))});
        });
      }
      case 'hw':{
        const choices=homework.filter(x=>roster.some(s=>s.id===x.student_id)&&!bindings.some(b=>b.homework_id===x.id)).map(x=>({...x,title:roster.find(s=>s.id===x.student_id).name+' · '+x.title}));
        if(!choices.length)return toast('Нет свободных домашних заданий у учеников курса');
        return edit('Обязательная работа',select('homework_id','Задание',choices),d=>api.insert('module_homework',{...d,module_id:id}));
      }
      case 'accept':return edit('Принять работу',h`<p>После зачёта всех обязательных работ может открыться следующая тема.</p>`,()=>api.courseSave('module_homework',{homework_id:id,module_id:bindings.find(x=>x.homework_id===id).module_id,accepted:true},'homework_id'));
      case 'file':return edit('Материал темы',h`${input('title','Название')}<input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp" required>`,async d=>{
        if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(d.file.type)||d.file.size>10485760)throw Error('Выберите PDF или изображение до 10 МБ');
        const entries=await api.select('course_resources',{eq:{module_id:id}});
        await api.addCourseFile(id,d.title,d.file,nextPos(entries));
      });
    }
  }));
}
