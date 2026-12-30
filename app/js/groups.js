import {h,mount,toast,pageHero} from './ui.js?v=202611091430';
export async function groups(view,[cid,gid],ctx){
 const {api,me}=ctx;
 if(me.role!=='tutor'||!api.demo)return;
 const courses=await api.select('courses');
 const c=courses.find(x=>x.id===cid)||courses[0];
 if(!c)return mount(view,h`<a href="#/courses">Сначала создайте курс →</a>`);
 const course_id=c.id,rows=t=>api.select(t,{eq:{course_id}});
 const [gs,links,students,enrolled,mods,rules]=await Promise.all([rows('course_groups'),rows('course_group_members'),api.select('students',{order:'name'}),rows('course_enrollments'),rows('course_modules'),rows('module_access')]);
 const roster=students.filter(s=>enrolled.some(e=>e.student_id===s.id));
 const g=gid==='new'?null:gs.find(x=>x.id===gid)||gs[0];
 const members=id=>links.filter(m=>m.group_id===id).map(m=>m.student_id);
 const ids=g?members(g.id):[];
 mount(view,h`${pageHero({eyebrow:'Физика',title:'Учебные ',accent:'группы',sub:'Один ученик может входить в несколько групп одного курса.'})}
 <div class="tools7">${courses.map(x=>h`<a class="btn ${x.id===course_id?'btn-primary':'btn-soft'}" href="#/groups/${x.id}">${x.title}</a>`)}<a class="btn btn-soft" href="#/courses/${course_id}">Зачислить на курс ↗</a></div>
 <div class="team7"><aside class="card stack"><a class="btn btn-soft" href="#/groups/${course_id}/new">＋ Новая группа</a>
 ${gs.map(x=>h`<a class="${x===g?'on':''}" href="#/groups/${course_id}/${x.id}">${x.title} <b>${members(x.id).length}</b></a>`)}</aside>
 <form class="card stack"><label class="field"><span>Название группы</span><input name="title" maxlength="60" required value="${g?.title||''}" placeholder="ОГЭ · Вечерняя"></label>
 <h3>Состав · <span data-count>${ids.length}</span></h3>
 <div>${roster.length?roster.map(s=>h`<label class="member7">${s.name} · ${s.grade||'—'} класс<input type="checkbox" name="student" value="${s.id}" ${ids.includes(s.id)?'checked':''}></label>`):'Зачислите учеников на курс.'}</div>
 <p class="hint">Снимите отметку, чтобы вывести ученика из группы. Ученик останется на курсе.</p>
 <h3>Доступ к темам</h3><p class="hint">Личные настройки важнее групповых. При конфликте групп действует запрет.</p>
 <div>${mods.map(m=>{const r=g&&rules.find(x=>x.group_id===g.id&&x.module_id===m.id);const all=rules.find(x=>!x.group_id&&!x.student_id&&x.module_id===m.id);return h`<label class="member7">${m.title}<select name="m-${m.id}"><option value="inherit">По курсу · ${all?.allowed?'открыто':'закрыто'}</option><option value="open" ${r?.allowed?'selected':''}>Открыть</option><option value="close" ${r?.allowed===false?'selected':''}>Закрыть</option></select></label>`})}</div>
 <button class="btn btn-primary">${g?'Сохранить изменения':'Создать группу'}</button><p class="hint">Демо · Состав и права сбросятся при перезагрузке.</p></form></div>`);
 const form=view.querySelector('form');
 form.onchange=()=>form.querySelector('[data-count]').textContent=new FormData(form).getAll('student').length;
 form.onsubmit=e=>{
 e.preventDefault();const f=new FormData(form);
 try{
 const id=api.editDemoGroup(course_id,g?.id,f.get('title').trim(),f.getAll('student'),mods.map(m=>[m.id,f.get('m-'+m.id)]));
 toast('Группа сохранена');const path='#/groups/'+course_id+'/'+id;
 if(location.hash===path)ctx.refresh();else location.hash=path;
 }catch(err){toast(err.message,'error')}
 };
}
