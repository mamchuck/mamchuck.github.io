import {videoHub} from './courses.js?v=164';
// Кабинеты ученика и родителя
import {
  h, mount, $, $$, I, toast, fmtDT, fmtD, fmtDay, plural, empty, hwStatus, levelLabel, safeFileName,
  pageHero, authorBar,
} from './ui.js?v=202611091430';
import { TUTOR } from './config.js?v=169';
import { trainerFamily } from './trainer.js?v=202611091430';
import { mockView, mockProgress, bindMockProgress } from './mock.js?v=202611091430';
import { mountTelegramBanner } from './telegram.js?v=202611091430';
import { loadGame, gameBlock, bindGame } from './game.js?v=202611091430';
import { drillPage, loadDrill, drillBlock } from './drill.js?v=202611091430';
import { loadDaily, questCard, reviewCard } from './daily.js?v=202611091430';
import { cardsPage } from './cards.js?v=202611091430';
import { theoryPage } from './theory.js?v=202611091430';

export const familyNav = (role) => (role === 'parent' ? [
  { path: '', label: 'Главная', icon: I.home },
  { path: 'homework', label: 'Домашние задания', short: 'ДЗ', icon: I.book },
  { path: 'lessons', label: 'Занятия', icon: I.calendar },
  { path: 'progress', label: 'Прогресс', icon: I.chart },
  { path: 'trainer', label: 'Банк задач', short: 'Задачи', icon: I.target },
  { path: 'theory', label: 'Теория', icon: I.theory, hl: true },
  { path: 'mock', label: 'Пробный экзамен', short: 'Пробник', icon: I.clock },
  { path: 'materials', label: 'Материалы', icon: I.folder },
] : [
  { path: '', label: 'Главная', icon: I.home },
  { path: 'homework', label: 'Домашка', icon: I.book },
  { path: 'videos', label: 'Видеоуроки', short: 'Видео', icon: h`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9v6l5-3z"/></svg>` },
  { path: 'trainer', label: 'Банк задач', short: 'Задачи', icon: I.target },
  { path: 'progress', label: 'Прогресс', icon: I.chart },
]);

const isStudent = (ctx) => ctx.me.role === 'student';

// Аккаунт без привязанного ученика: по центру экрана + ввод кода приглашения
function noChild(view, ctx) {
  mount(view, h`<div class="empty-screen"><div class="card empty-card stack">
    <span class="empty-icon">${I.users}</span>
    <h2>Кабинет пока не подключён</h2>
    <p class="muted">Попросите у преподавателя ссылку или код приглашения и введите код ниже.</p>
    <form id="join-code" class="stack">
      <input name="code" class="code-input" placeholder="A1B2C3D4E5F6" maxlength="12" autocomplete="off" required aria-label="Код приглашения">
      <button class="btn btn-primary btn-block">Подключиться</button>
    </form></div></div>`);
  $('#join-code', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button', e.target); btn.disabled = true; btn.classList.add('loading');
    try { await ctx.api.rpc('redeem_invitation', { p_code: e.target.code.value.trim() }); toast('Готово!'); location.hash = '#/'; location.reload(); }
    catch (err) { toast(err.message, 'error'); btn.disabled = false; btn.classList.remove('loading'); }
  });
}

async function openFile(api, path) {
  const w = window.open('', '_blank');
  try { const url = await api.fileUrl(path); if (w) w.location = url; else location.href = url; }
  catch (e) { w?.close(); toast(e.message, 'error'); }
}
function bindFiles(view, api) {
  $$('[data-open]', view).forEach((b) => b.addEventListener('click', () => openFile(api, b.dataset.open)));
}
const matLink = (m) => (m.file_path
  ? h`<button class="file-pill" data-open="${m.file_path}">${I.file}<span>${m.title}</span></button>`
  : h`<a class="file-pill" href="${m.url}" target="_blank" rel="noopener noreferrer">${I.link}<span>${m.title}</span></a>`);

const lessonItem = (l, mats = []) => h`
  <div class="item"><div class="item-main">
    <div class="item-title">${l.topic || l.subject}</div>
    <div class="item-meta">${l.subject} · ${fmtDT(l.starts_at)} · ${l.duration_min} мин</div>
    ${l.report ? h`<div class="item-text report">${l.report}</div>` : ''}
    ${mats.length ? h`<div class="files">${mats.map(matLink)}</div>` : ''}</div>
    ${l.status === 'cancelled' ? h`<span class="badge muted">Отменено</span>` : l.status === 'done' ? h`<span class="badge ok">Проведено</span>` : ''}</div>`;

const hwItem = (x, sub) => {
  const st = hwStatus(x, sub);
  return h`<a class="item item-link" href="#/hw/${x.id}"><div class="item-main">
    <div class="item-title">${x.title}</div>
    <div class="item-meta">${x.subject} · срок ${fmtD(x.due_at)}${sub?.grade ? ` · оценка ${sub.grade}` : ''}</div></div>
    <span class="badge ${st.cls}">${st.label}</span></a>`;
};

// ============================================================

function deadline(task) {
  const time = Date.parse(task.due_at);
  return Number.isFinite(time) ? time : Infinity;
}

function studentOverview(next, links, week, open, submitted, total) {
  const task = open[0];
  const later = week.filter(l => l.id !== next?.id);
  const live = next && Date.parse(next.starts_at) <= Date.now();
  return h`<div class="focus163">
    <section class="lesson163">
      <span>${live ? 'Занятие идёт' : 'Ближайшее занятие'}</span>
      <h2>${next ? next.topic || next.subject : 'Ждём дату занятия'}</h2>
      <p>${next ? fmtDT(next.starts_at) + ' · ' + next.duration_min + ' мин' : 'Здесь появится время следующей встречи.'}</p>
      <div>${next ? joinLink(links,next) : ''}<a href="#/lessons">Расписание →</a></div>
    </section>
    <section class="task163">
      <span>Домашка · сдано ${submitted} из ${total}</span>
      <h2>${task ? task.title : total ? 'Всё сдано' : 'Заданий пока нет'}</h2>
      <p>${task ? deadline(task) === Infinity ? 'Без срока' : (deadline(task)<Date.now() ? 'Срок прошёл · ' : 'Сдать до ') + fmtDT(task.due_at) : 'Можно потренироваться в банке задач.'}</p>
      <div>${task ? h`<a class="btn btn-primary" href="#/hw/${task.id}">Открыть задание</a>` : h`<a class="btn btn-primary" href="#/trainer">К задачам</a>`}<a href="#/homework">Вся домашка →</a></div>
    </section>
  </div>
  ${later.length ? h`<section class="card mc-week"><div class="card-head"><h2>Ещё в ближайшие 7 дней</h2></div>
    ${later.map(l=>h`<div class="mc-line"><div><b>${l.topic||l.subject}</b><div class="item-meta">${fmtDT(l.starts_at)} · ${l.duration_min} мин</div></div>${joinLink(links,l)}</div>`)}</section>` : ''}`;
}

async function home(view, _p, ctx) {
  const sid = ctx.studentId;
  if (!sid) return noChild(view, ctx);
  const { api } = ctx;
  const student = ctx.students.find((s) => s.id === sid);
  const [lessons, hws, subs, daily] = await Promise.all([
    api.select('lessons_public', { eq: { student_id: sid }, order: 'starts_at' }),
    api.select('homework', { eq: { student_id: sid }, order: 'due_at' }),
    api.select('submissions', { eq: { student_id: sid } }),
    isStudent(ctx) ? loadDaily(api) : {},
  ]);
  const upcoming = lessons.filter(l => l.status === 'planned' && Date.parse(l.starts_at)+l.duration_min*60000>Date.now());
  const next = upcoming[0];
  const week = upcoming.filter(l => Date.parse(l.starts_at)<Date.now()+7*86400000);
  const links = await meetingLinks(ctx, [next,...week].filter(Boolean));
  const subBy = Object.fromEntries(subs.map((s) => [s.homework_id, s]));
  const open = hws.filter((x) => !subBy[x.id]).sort((a,b)=>deadline(a)-deadline(b));
  const reports = lessons.filter((l) => l.status === 'done' && l.report).reverse().slice(0, 3);
  const first = isStudent(ctx) ? (ctx.me.full_name || '').split(' ')[0] : '';

  mount(view, h`
    ${isStudent(ctx)
    ? pageHero({ eyebrow: `Личный кабинет · ${student.grade ? student.grade + ' класс' : 'ученик'}`, title: first ? 'Привет, ' : 'Привет!', accent: first, after: first ? '!' : '', sub: fmtDay(Date.now()), actions: h`<a class="btn btn-soft" href="#/progress">Мой прогресс →</a>` })
    : pageHero({ eyebrow: 'Кабинет родителя', title: 'Успехи: ', accent: student.name, sub: fmtDay(Date.now()) })}

    ${isStudent(ctx) ? studentOverview(next,links,week,open,hws.length-open.length,hws.length) : h`
    <section class="hero card">
      <span class="hero-label">${next && Date.parse(next.starts_at)<=Date.now() ? 'Занятие идёт' : 'Следующее занятие'}</span>
      ${next ? h`<div class="hero-title">${next.subject}${next.topic ? ` · ${next.topic}` : ''}</div>
        <div class="hero-meta">${I.calendar}<span>${fmtDT(next.starts_at)} · ${next.duration_min} мин</span></div>
        ${joinLink(links,next)}`
    : h`<div class="hero-title">Пока не запланировано</div>`}
    </section>
    <div class="stats">
      <a class="stat" href="#/homework"><span>ДЗ не сдано</span><b class="${open.length ? 'text-warn' : ''}">${open.length}</b></a>
      <a class="stat" href="#/lessons"><span>Занятий проведено</span><b>${lessons.filter((l) => l.status === 'done').length}</b></a>
    </div>
    `}
    ${questCard(daily.quest)}
    <div class="grid-2">
      <section class="card"><div class="card-head"><h2>Домашние задания</h2><a href="#/homework" class="link">Все</a></div>
        ${open.length ? h`<div class="list">${open.slice(0, 5).map((x) => hwItem(x, null))}</div>` : empty('Всё сдано 🎉', I.check)}</section>
      <section class="card"><div class="card-head"><h2>Последние отчёты</h2><a href="#/lessons" class="link">Все</a></div>
        ${reports.length ? h`<div class="list">${reports.map(l=>lessonItem(l))}</div>` : empty('Отчётов пока нет', I.book)}</section>
    </div>
    <section class="card contact-card">${authorBar(TUTOR)}</section>`);
  mountTelegramBanner(view, ctx);
}

async function homework(view, [filter], ctx) {
  const sid = ctx.studentId;
  if (!sid) return noChild(view, ctx);
  const [hws, subs] = await Promise.all([
    ctx.api.select('homework', { eq: { student_id: sid }, order: 'created_at', asc: false }),
    ctx.api.select('submissions', { eq: { student_id: sid } }),
  ]);
  const subBy = Object.fromEntries(subs.map((s) => [s.homework_id, s]));
  const filters = [['all','Все'],['todo','К сдаче'],['overdue','Просрочено'],['submitted','На проверке'],['reviewed','Проверено']];
  const current = filters.some(([key])=>key===filter) ? filter : 'all';
  const rows = hws.map(task=>({task,sub:subBy[task.id],status:hwStatus(task,subBy[task.id])}));
  const matches = key=>rows.filter(r=>key==='all'||r.status.key===key);
  const list = matches(current);
  const order = ['overdue','todo','submitted','reviewed'];
  list.sort((a,b)=>order.indexOf(a.status.key)-order.indexOf(b.status.key) ||
    (a.sub ? Date.parse(b.task.created_at)-Date.parse(a.task.created_at) : deadline(a.task)-deadline(b.task)));
  mount(view,h`
    ${pageHero({eyebrow:'Физика',title:'Домашние ',accent:'задания'})}
    <nav class="filters163" aria-label="Статус задания">${filters.map(([key,label])=>h`
      <a href="${key==='all'?'#/homework':'#/homework/'+key}" aria-current="${key===current?'page':'false'}">${label} <b>${matches(key).length}</b></a>`)}</nav>
    ${list.length?h`<div class="tasks163">${list.map(({task,sub,status})=>h`
      <a class="sheet163" href="#/hw/${task.id}">
        <span class="badge ${status.cls}">${status.label}</span>
        <h2>${task.title}</h2>
        <p>${sub?.grade!=null?'Оценка · '+sub.grade:deadline(task)===Infinity?'Без срока':'Срок · '+fmtDT(task.due_at)}</p>
        <strong>${sub?'Подробнее':'Открыть задание'} →</strong>
      </a>`)}</div>`:empty(rows.length?'В этой категории заданий нет':'Преподаватель пока не выдал заданий',I.book)}`);
}

async function hwDetail(view, [id], ctx) {
  const { api } = ctx;
  const [hw] = await api.select('homework', { eq: { id } });
  if (!hw) return mount(view, empty('Задание не найдено', I.book));
  const [[sub], mats] = await Promise.all([
    api.select('submissions', { eq: { homework_id: id } }),
    api.select('materials', { eq: { homework_id: id } }),
  ]);
  const st = hwStatus(hw, sub);
  const canSubmit = isStudent(ctx) && !sub?.reviewed_at;
  mount(view, h`
    <a href="#/homework" class="back">${I.back} Домашние задания</a>
    <div class="page-head"><div><h1>${hw.title}</h1><p class="muted">${hw.subject} · срок ${fmtD(hw.due_at)}</p></div>
      <span class="badge ${st.cls}">${st.label}</span></div>
    <section class="card stack"><h2>Задание</h2>
      <p class="pre">${hw.description || 'Без описания'}</p>
      ${mats.length ? h`<div class="files">${mats.map(matLink)}</div>` : ''}</section>
    ${sub?.reviewed_at ? h`<section class="card stack feedback"><div class="card-head"><h2>Проверено</h2>${sub.grade ? h`<span class="grade">${sub.grade}</span>` : ''}</div>
      <p class="pre">${sub.feedback || 'Без комментария'}</p></section>` : ''}
    <section class="card stack"><h2>${canSubmit ? (sub ? 'Ваш ответ (можно изменить до проверки)' : 'Ваш ответ') : 'Ответ ученика'}</h2>
      ${canSubmit ? h`
        <form id="sf" class="stack">
          <textarea name="answer" rows="6" placeholder="Напишите ответ или комментарий к решению" aria-label="Ответ">${sub?.answer || ''}</textarea>
          <label class="field"><span>Фото или файл решения</span><input type="file" name="file" accept="image/*,.pdf,.doc,.docx"></label>
          ${sub?.file_path ? h`<button type="button" class="file-pill" data-open="${sub.file_path}">${I.file}<span>Прикреплённый файл</span></button>` : ''}
          <button class="btn btn-primary">${sub ? 'Обновить ответ' : 'Отправить на проверку'}</button>
        </form>` : sub ? h`
          <p class="pre">${sub.answer || '—'}</p>
          ${sub.file_path ? h`<button class="file-pill" data-open="${sub.file_path}">${I.file}<span>Файл решения</span></button>` : ''}
          <p class="muted small">Сдано ${fmtDT(sub.submitted_at)}</p>` : h`<p class="muted">Ещё не сдано</p>`}
    </section>`);
  bindFiles(view, api);
  $('#sf', view)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, btn = $('button:not([type=button])', f);
    const answer = f.answer.value.trim(), file = f.file.files[0];
    if (!answer && !file && !sub?.file_path) return toast('Напишите ответ или прикрепите файл', 'error');
    if (file && file.size > 20 * 1024 * 1024) return toast('Файл больше 20 МБ', 'error');
    btn.disabled = true; btn.classList.add('loading');
    try {
      let file_path = sub?.file_path || null;
      if (file) { file_path = `${hw.student_id}/submissions/${safeFileName(file)}`; await api.upload(file_path, file); }
      if (sub) await api.update('submissions', sub.id, { answer, file_path });
      else await api.insert('submissions', { homework_id: hw.id, student_id: hw.student_id, answer, file_path });
      toast('Ответ отправлен'); ctx.refresh();
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; btn.classList.remove('loading'); }
  });
}

// Доска ученика: рисует сам ученик вместе с преподавателем; родитель только смотрит
async function lessons(view, _p, ctx) {
  const sid = ctx.studentId;
  if (!sid) return noChild(view, ctx);
  const [all, mats] = await Promise.all([
    ctx.api.select('lessons_public', { eq: { student_id: sid }, order: 'starts_at' }),
    ctx.api.select('materials', { eq: { student_id: sid } }),
  ]);
  const of = (l) => mats.filter((m) => m.lesson_id === l.id);
  const up = all.filter((l) => l.status === 'planned');
  const links = await meetingLinks(ctx,up);
  const past = all.filter((l) => l.status !== 'planned').reverse();
  mount(view, h`
    ${pageHero({ eyebrow: 'Занятия', title: 'Расписание и ', accent: 'отчёты' })}
    <div class="section-head"><h2>Расписание</h2></div>
    ${up.length ? h`<div class="list card">${up.map((l) => h`<div>${lessonItem(l,of(l))}${joinLink(links,l)}</div>`)}</div>` : empty('Нет запланированных занятий', I.calendar)}
    <div class="section-head"><h2>История и отчёты</h2></div>
    ${past.length ? h`<div class="list card">${past.map((l) => lessonItem(l, of(l)))}</div>` : empty('Пока нет проведённых занятий', I.book)}`);
  bindFiles(view, ctx.api);
}

async function materials(view, _p, ctx) {
  const sid = ctx.studentId;
  if (!sid) return noChild(view, ctx);
  const mats = await ctx.api.select('materials', { eq: { student_id: sid }, order: 'created_at', asc: false });
  const subjects = [...new Set(mats.map((m) => m.subject || 'Прочее'))].sort((a, b) => (a === 'Прочее') - (b === 'Прочее') || a.localeCompare(b, 'ru'));
  let subj = '';
  mount(view, h`
    ${pageHero({ eyebrow: 'Материалы', title: 'Файлы и ', accent: 'конспекты', sub: plural(mats.length, 'материал', 'материала', 'материалов') })}
    ${mats.length ? h`<div class="toolbar">
      ${subjects.length > 1 ? h`<div class="seg seg-inline">${['', ...subjects].map((s) => h`<button type="button" data-subj="${s}" class="${s === subj ? 'on' : ''}">${s || 'Все'}</button>`)}</div>` : ''}
      <input type="search" id="q" placeholder="Поиск по названию или теме" aria-label="Поиск"></div>` : ''}
    <div id="mats"></div>`);
  const render = () => {
    const text = $('#q', view)?.value.trim().toLowerCase() || '';
    const list = mats.filter((m) => (!subj || (m.subject || 'Прочее') === subj) && (!text || `${m.title} ${m.topic || ''}`.toLowerCase().includes(text)));
    const box = $('#mats', view);
    if (!list.length) return mount(box, empty(mats.length ? 'Ничего не найдено' : 'Материалов пока нет', I.folder));
    mount(box, h`${subjects.filter((s) => list.some((m) => (m.subject || 'Прочее') === s)).map((s) => {
      const rows = list.filter((m) => (m.subject || 'Прочее') === s);
      const topics = [...new Set(rows.map((m) => m.topic || ''))].sort((a, b) => (a === '') - (b === '') || a.localeCompare(b, 'ru'));
      return h`<section class="card lib-card"><div class="card-head"><h2>${s}</h2><span class="muted small">${plural(rows.length, 'файл', 'файла', 'файлов')}</span></div>
        ${topics.map((t) => h`${topics.length > 1 || t ? h`<div class="lib-group"><span>${t || 'Другое'}</span></div>` : ''}
          <div class="list">${rows.filter((m) => (m.topic || '') === t).map((m) => h`
            <div class="item"><span class="item-icon">${m.file_path ? I.file : I.link}</span>
              <div class="item-main"><div class="item-title">${m.title}</div><div class="item-meta">${fmtD(m.created_at)}${m.homework_id ? ' · к домашнему заданию' : m.lesson_id ? ' · к уроку' : ''}</div></div>
              ${m.file_path ? h`<button class="btn btn-soft btn-sm" data-open="${m.file_path}">Открыть</button>`
    : h`<a class="btn btn-soft btn-sm" href="${m.url}" target="_blank" rel="noopener noreferrer">Открыть</a>`}</div>`)}</div>`)}
      </section>`;
    })}`);
    bindFiles(box, ctx.api);
  };
  render();
  $('#q', view)?.addEventListener('input', render);
  $$('[data-subj]', view).forEach((b) => b.addEventListener('click', () => {
    subj = b.dataset.subj; $$('[data-subj]', view).forEach((x) => x.classList.toggle('on', x === b)); render();
  }));
}

async function progress(view, _p, ctx) {
  const sid = ctx.studentId;
  if (!sid) return noChild(view, ctx);
  const [rows, game, drill, mocks] = await Promise.all([
    ctx.api.select('topic_progress', { eq: { student_id: sid }, order: 'topic' }), loadGame(ctx.api, sid), loadDrill(ctx.api, sid),
    mockProgress(ctx.api, sid, { who: isStudent(ctx) ? 'student' : 'parent' }).catch(() => '')]);
  const subjects = [...new Set(rows.map((r) => r.subject))];
  mount(view, h`
    ${pageHero({ eyebrow: 'Физика', title: isStudent(ctx) ? 'Мой ' : '', accent: isStudent(ctx) ? 'прогресс' : 'Прогресс' })}
    ${game ? gameBlock(game, { canClaim: isStudent(ctx), studentId: sid, afterGoal: drillBlock(drill, { canPlay: isStudent(ctx) }) }) : drillBlock(drill, { canPlay: isStudent(ctx) })}
    ${mocks}
    ${rows.length ? h`<div class="section-head"><h2>Темы от преподавателя</h2></div>` : ''}
    ${rows.length ? h`<div class="stats">${subjects.map((s) => {
      const r = rows.filter((x) => x.subject === s);
      return h`<div class="stat"><span>${s}</span><b>${Math.round(r.reduce((a, x) => a + x.level, 0) / r.length)}%</b></div>`;
    })}</div>
    ${subjects.map((s) => h`<section class="card"><h3>${s}</h3><div class="progress-list">
      ${rows.filter((r) => r.subject === s).map((r) => h`<div class="progress-row">
        <span class="p-topic">${r.topic}</span>
        <span class="bar" role="progressbar" aria-valuenow="${r.level}" aria-valuemin="0" aria-valuemax="100"><i style="width:${r.level}%"></i></span>
        <span class="p-level">${levelLabel(r.level)}</span></div>`)}</div></section>`)}`
    : game || drill || mocks ? '' : empty('Преподаватель ещё не отметил темы', I.chart)}`);
  bindMockProgress(view);
  bindGame(view, ctx, () => progress(view, _p, ctx));
}

export const familyRoutes = { theory: theoryPage, videos: videoHub, cards: cardsPage, razminka: drillPage, trainer: trainerFamily, mock: mockView, '': home, homework, hw: hwDetail, lessons, materials, progress };

async function meetingLinks(ctx,rows){
  if(!isStudent(ctx)||!rows.length)return new Map();
  try{
    const ids=[...new Set(rows.map(l=>l.id))];
    const data=await ctx.api.select('lesson_meetings',{eq:{lesson_id:ids}});
    return new Map(data.filter(r=>r.gate||/^https:\/\/telemost\.yandex\.(ru|com)\/j\/[\w-]+$/.test(r.url)).map(r=>[r.lesson_id,r.url||r]));
  }catch{return null;}
}
function joinLink(links,l){
  if(!links)return h`<small>Ссылка на встречу временно недоступна</small>`;
  const gate=links.get(l.id);
  if(gate?.gate)return gate.available?h`<a class="btn btn-primary mc-call" href="#/videos/${gate.gate}">Мини-тест для входа →</a>`:h`<small>Преподавателю нужно открыть тему для допуска.</small>`;
  return links.has(l.id)?h`<a class="btn btn-primary mc-call" target="_blank" rel="noopener noreferrer" href="${links.get(l.id)}">Войти в Телемост ↗</a>`:'';
}
