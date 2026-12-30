import {physicsBank} from '../../bank/bank.js?v=168';
import {lesson,isLesson} from './topic.js?v=164';
import {directory} from './catalog.js';
import { CONFIG, TUTOR } from './config.js?v=169';
import { h, mount, $, $$, I, toast, modal, spinner, authorBar, pageHero, getTheme, setTheme, isDark } from './ui.js?v=202611091430';

import { backupCard, bindBackup } from './backup.js?v=202611091430';
import { renderTelegramCard, renderReminderCard } from './telegram.js?v=202611091430';


if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) {
  document.getElementById('app').textContent = 'Вход временно недоступен. Проверьте настройки подключения.';
  throw new Error('Missing Supabase configuration');
}
const api = (await import('./api.js?v=169')).createApi(CONFIG);

const root = $('#app');
const ctx = { api, me: null, students: [], studentId: null };
const CODE_KEY = 'tutoros-invite';
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} },
};

// ---------- Запуск ----------
let tutorRoutes,tutorNav,familyRoutes,familyNav;
let launch=0;
async function start() {
  const seq=++launch;
  // Ссылка-приглашение: #/join/КОД
  const m = location.hash.match(/^#\/join\/([A-Za-z0-9]+)/);
  if (m) { store.set(CODE_KEY, m[1].toUpperCase()); history.replaceState(null, '', location.pathname); }

  mount(root, spinner());
  try {
    ctx.me = await api.me();
    if(seq!==launch)return;
    if(ctx.me?.role==='tutor')({tutorRoutes,tutorNav}=await import('./tutor.js?v=167'));
    else if(ctx.me)({familyRoutes,familyNav}=await import('./family.js?v=164'));
    if(seq!==launch)return;
  } catch (e) {
    return mount(root, h`<div class="center-screen"><div class="card auth-card"><h1>Ошибка подключения</h1><p class="muted">${e.message}</p>
      <button class="btn btn-primary" onclick="location.reload()">Повторить</button></div></div>`);
  }
  if (!ctx.me) return renderAuth();

  const code = store.get(CODE_KEY);
  if (code && ctx.me.role !== 'tutor') {
    try {
      if (!(await api.rpc('redeem_invitation', { p_code: code }))) throw new Error('Ссылка недействительна: истекла или уже использована. Попросите новую.');
      toast('Доступ открыт'); ctx.me = await api.me();
    }
    catch (e) { toast(e.message, 'error'); }
    store.set(CODE_KEY, null);
  }
  // Согласие на обработку ПДн (152-ФЗ): один раз на редакцию документа. Нет функции в базе — не блокируем вход.
  if (ctx.me.role !== 'tutor') {
    let st = null;
    try { st = await api.rpc('consent_state'); } catch {}
    if (!api.demo && st && !st.pd) return renderConsent();
  }
  if (ctx.me.role === 'pending') return renderJoin();

  if (ctx.me.role !== 'tutor') {
    const ms = await api.select('student_memberships');
    ctx.students = ms.length ? await api.select('students', { eq: { id: ms.map((x) => x.student_id) }, order: 'name' }) : [];
    const saved = store.get('tutoros-child');
    ctx.studentId = ctx.students.find((s) => s.id === saved)?.id || ctx.students[0]?.id || null;
  }
  renderShell();
  route();
}

api.onAuth((ev) => {
  if (ev === 'PASSWORD_RECOVERY') renderNewPassword();
  if (ev === 'SIGNED_OUT') { ctx.me = null; renderAuth(); }
});

// ---------- Вход / регистрация ----------
function renderAuth(tab = store.get(CODE_KEY) ? 'signup' : 'login') {
  const hasCode = !!store.get(CODE_KEY);
  mount(root, h`
  <div class="center-screen">
    <div class="auth-card card">
      <div class="brand brand-lg"><span class="logo logo-outline" aria-hidden="true"><span>M<sup>2</sup></span></span><span class="brand-name">mamchuck</span></div>
      <div class="ph-cover"><div aria-hidden="true" class="atom"><i></i><i></i><i></i><b></b></div><span class="capsule">ОГЭ и ЕГЭ</span>
      <h1 class="hero-h1">Физика<span class="grad">.</span></h1>
      </div>
      ${hasCode ? h`<p class="notice">Вас пригласили в личный кабинет. Зарегистрируйтесь или войдите — доступ откроется автоматически.</p>` : ''}
      ${api.demo ? h`
        <p class="notice">Выберите кабинет. Отметки уроков и теории хранятся в этой вкладке. Остальные изменения сбросятся при обновлении.</p>
        <div class="demo-roles">
          ${api.profiles.map((p) => h`<button class="btn btn-soft" data-demo="${p.id}">${{ tutor: 'Преподаватель', student: 'Ученик', parent: 'Родитель' }[p.role]}<small>${p.full_name}</small></button>`)}
        </div>` : h`
        <div class="seg" role="tablist">
          <button role="tab" class="${tab === 'login' ? 'on' : ''}" data-tab="login">Вход</button>
          <button role="tab" class="${tab === 'signup' ? 'on' : ''}" data-tab="signup">Регистрация</button>
        </div>
        <form id="auth-form" class="stack">
          ${tab === 'signup' ? h`<label class="field"><span>Имя</span><input name="name" required autocomplete="name" placeholder="Как к вам обращаться"></label>` : ''}
          <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
          <label class="field"><span>Пароль</span><input name="password" type="password" required minlength="${tab === 'login' ? 6 : 8}"
            autocomplete="${tab === 'login' ? 'current-password' : 'new-password'}"></label>
          <button class="btn btn-primary btn-block" type="submit">${tab === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
          ${tab === 'login' ? h`<button type="button" class="link-btn" id="forgot">Забыли пароль?</button>` : ''}
        </form>`}
      ${api.demo ? '' : h`<p class="hint auth-legal">Продолжая, вы соглашаетесь с <a href="../legal/privacy/" target="_blank" rel="noopener">Политикой обработки персональных данных</a>. <a href="../legal/offer/" target="_blank" rel="noopener">Договор-оферта</a>.</p>`}
      ${authorBar(TUTOR)}
    </div>
  </div>`);

  $$('[data-demo]').forEach((b) => b.addEventListener('click', async () => { await api.demoLogin(b.dataset.demo); location.hash = ''; start(); }));
  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => renderAuth(b.dataset.tab)));
  $('#forgot')?.addEventListener('click', () => modal({
    title: 'Восстановление пароля', submit: 'Отправить ссылку',
    body: h`<p class="muted">Пришлём письмо со ссылкой для смены пароля.</p>
      <label class="field"><span>Email</span><input name="email" type="email" required></label>`,
    onSubmit: async (d) => { await api.resetPassword(d.email); toast('Письмо отправлено — проверьте почту'); },
  }));
  $('#auth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, d = Object.fromEntries(new FormData(f));
    const btn = $('button[type=submit]', f); btn.disabled = true; btn.classList.add('loading');
    try {
      if (tab === 'login') await api.signIn(d.email.trim(), d.password);
      else if (!(await api.signUp(d.email.trim(), d.password, d.name.trim()))) {
        toast('Подтвердите email по ссылке из письма, затем войдите'); renderAuth('login'); return;
      }
      start();
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; btn.classList.remove('loading'); }
  });
}

function renderNewPassword() {
  mount(root, h`<div class="center-screen"><div class="auth-card card">
    <h1>Новый пароль</h1>
    <form id="np" class="stack"><label class="field"><span>Пароль</span><input name="p" type="password" minlength="8" required autocomplete="new-password"></label>
    <button class="btn btn-primary btn-block">Сохранить</button></form></div></div>`);
  $('#np').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api.updatePassword(e.target.p.value); toast('Пароль изменён'); history.replaceState(null, '', location.pathname); start(); }
    catch (err) { toast(err.message, 'error'); }
  });
}

// Отдельное согласие на обработку персональных данных — до входа в кабинет
function renderConsent() {
  const parent = ctx.me.role === 'parent';
  mount(root, h`<div class="center-screen"><div class="auth-card card stack">
    <div class="brand brand-lg"><span class="logo logo-outline" aria-hidden="true"><span>M<sup>2</sup></span></span><span class="brand-name">mamchuck</span></div>
    <h1>Согласие на обработку данных</h1>
    <p class="muted">Кабинет хранит расписание, домашние задания и результаты ученика. По закону для этого нужно ваше согласие.
      Если ученику нет 18 лет, согласие даёт родитель.</p>
    <form id="consent" class="stack">
      <label class="consent-check"><input type="checkbox" name="ok" required>
        <span>${parent ? 'Я родитель (законный представитель) ученика. ' : ''}Я ознакомлен(а) с
          <a href="../legal/consent/" target="_blank" rel="noopener">Согласием на обработку персональных данных</a> и
          <a href="../legal/privacy/" target="_blank" rel="noopener">Политикой</a> и даю согласие на обработку ${parent ? 'своих данных и данных ребёнка' : 'моих данных'}${parent ? '' : '. Мне есть 18 лет, либо мой родитель (законный представитель) знает о кабинете и согласен'}.</span></label>
      <button class="btn btn-primary btn-block">Продолжить</button>
      <button type="button" class="link-btn" id="lo">Выйти</button>
    </form></div></div>`);
  $('#lo').addEventListener('click', logout);
  $('#consent').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button.btn-primary', e.target); btn.disabled = true; btn.classList.add('loading');
    try { await api.rpc('consent_accept', { p_kind: 'pd' }); start(); }
    catch (err) { toast(err.message, 'error'); btn.disabled = false; btn.classList.remove('loading'); }
  });
}

// Аккаунт создан, но ещё не привязан к ученику
function renderJoin() {
  mount(root, h`<div class="center-screen"><div class="auth-card card">
    <div class="brand brand-lg"><span class="logo logo-outline" aria-hidden="true"><span>M<sup>2</sup></span></span><span class="brand-name">mamchuck</span></div>
    <h1>Введите код приглашения</h1>
    <p class="muted">Код выдаёт преподаватель. Он одноразовый и действует ограниченное время.</p>
    <form id="join" class="stack">
      <label class="field"><span>Код</span><input name="code" required autocomplete="off" class="code-input" placeholder="A1B2C3D4E5F6A7B8" maxlength="32"></label>
      <button class="btn btn-primary btn-block">Подключиться</button>
      <button type="button" class="link-btn" id="lo">Выйти</button>
    </form></div></div>`);
  $('#lo').addEventListener('click', logout);
  $('#join').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      if (!(await api.rpc('redeem_invitation', { p_code: e.target.code.value.trim() }))) throw new Error('Код неверный, истёк или уже использован');
      toast('Готово!'); start();
    }
    catch (err) { toast(err.message, 'error'); }
  });
}

async function logout() { ++launch; await api.signOut(); ctx.me = null; location.hash = ''; renderAuth('login'); }

// ---------- Каркас ----------
const isTutor = () => ctx.me.role === 'tutor';

function renderShell() {
  const nav = isTutor() ? tutorNav.filter(item => !["groups","studio"].includes(item.path)) : familyNav(ctx.me.role);
  const roleName = { tutor: 'Преподаватель', student: 'Ученик', parent: 'Родитель' }[ctx.me.role];
  const childPicker = !isTutor() && ctx.students.length > 1 ? h`
    <label class="child-pick"><span class="sr">Ребёнок</span><select class="child-select">
      ${ctx.students.map((s) => h`<option value="${s.id}" ${s.id === ctx.studentId ? 'selected' : ''}>${s.name}</option>`)}
    </select></label>` : '';
  mount(root, h`
  <div class="shell ${ctx.me.role}">
    <aside class="sidebar">
      <div class="brand"><span class="logo logo-outline" aria-hidden="true"><span>M<sup>2</sup></span></span><span class="brand-name">mamchuck</span></div>
      ${childPicker}
      ${api.demo ? h`<button type="button" class="demo-switch" data-switch-role>Сменить роль</button>` : ''}
      <nav class="nav">${nav.map((n) => h`<a href="#/${n.path}" data-nav="${n.path}" class="${n.hl ? 'nav-hl' : ''}">${n.icon}<span>${n.label}</span></a>`)}</nav>
      <div class="side-foot">
        <a href="#/settings" class="me" data-nav="settings">
          <span class="avatar">${(ctx.me.full_name || ctx.me.email || '?')[0].toUpperCase()}</span>
          <span class="me-text"><b>${ctx.me.full_name || 'Без имени'}</b><small>${roleName}</small></span>
          <button class="icon-btn theme-btn" data-theme-toggle aria-label="Сменить тему">${isDark() ? I.sun : I.moon}</button></a>
      </div>
    </aside>
    <header class="topbar">
      <div class="brand"><span class="logo logo-outline" aria-hidden="true"><span>M<sup>2</sup></span></span><span class="brand-name">mamchuck</span></div>
      ${childPicker}
      ${api.demo ? h`<button type="button" class="demo-switch" data-switch-role>Сменить роль</button>` : ''}
      <button class="icon-btn" data-theme-toggle aria-label="Сменить тему">${isDark() ? I.sun : I.moon}</button>
      <a href="#/settings" class="icon-btn" aria-label="Настройки">${I.settings}</a>
    </header>
    <main id="view" class="view" tabindex="-1"></main>
    <nav class="tabbar">${(nav.length > 5 ? nav.slice(0, 4) : nav).map((n) => h`<a href="#/${n.path}" data-nav="${n.path}">${n.icon}<span>${n.short || n.label}</span></a>`)}
      ${nav.length > 5 ? h`<button type="button" class="tab-more" data-more>${I.more}<span>Ещё</span></button>` : ''}</nav>

  </div>`);
  $$('.child-select').forEach((sel) => sel.addEventListener('change', () => {
    ctx.studentId = sel.value; store.set('tutoros-child', sel.value);
    $$('.child-select').forEach((s) => { s.value = sel.value; });
    route();
  }));
  $$('[data-switch-role]').forEach(b=>b.addEventListener('click',logout));
  $('[data-more]')?.addEventListener('click', () => {
    const m = modal({ title: 'Разделы', body: h`<nav class="more-nav">${nav.slice(4).map((n) => h`<a href="#/${n.path}">${n.icon}<span>${n.label}</span></a>`)}
      <a href="#/settings">${I.settings}<span>Настройки</span></a></nav>` });
    $$('.more-nav a', m.el).forEach((a) => a.addEventListener('click', () => m.close()));
  });
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    setTheme(isDark() ? 'light' : 'dark');
    $$('[data-theme-toggle]').forEach((x) => mount(x, h`${isDark() ? I.sun : I.moon}`));
    if (location.hash.startsWith('#/settings')) route();
  }));
}

// ---------- Маршрутизация ----------
const settingsView = async (view) => {
  mount(view, h`
    ${pageHero({ eyebrow: 'Настройки', title: 'Безопасность и ', accent: 'оформление' })}
    <div class="stack">

      <form class="card stack" id="f-pass"><h2>Пароль</h2>
        <label class="field"><span>Новый пароль</span><input name="p" type="password" minlength="8" required autocomplete="new-password"></label>
        <button class="btn btn-primary">Изменить пароль</button></form>
    </div>
    <section class="card stack theme-card"><h2>Оформление</h2>
      <div class="seg" role="radiogroup" aria-label="Тема">
        ${[['auto', 'Как на устройстве'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([v, l]) => h`<button type="button" role="radio" aria-checked="${getTheme() === v}" class="${getTheme() === v ? 'on' : ''}" data-set-theme="${v}">${l}</button>`)}
      </div></section>
    <section class="card stack" id="tg-card"></section>
    ${isTutor() ? h`<section class="card stack" id="rem-card"></section>` : ''}
    ${isTutor() ? backupCard() : ''}
    <button class="btn btn-ghost logout-btn" id="logout">${I.logout} Выйти из аккаунта</button>`);
  $('#f-pass').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api.updatePassword(e.target.p.value); e.target.reset(); toast('Пароль изменён'); }
    catch (err) { toast(err.message, 'error'); }
  });
  $('#logout').addEventListener('click', logout);
  bindBackup(view, api, () => settingsView(view));
  renderTelegramCard($('#tg-card', view), ctx);
  if (isTutor()) renderReminderCard($('#rem-card', view), ctx);
  $$('[data-set-theme]', view).forEach((b) => b.addEventListener('click', () => {
    setTheme(b.dataset.setTheme);
    $$('[data-theme-toggle]').forEach((x) => mount(x, h`${isDark() ? I.sun : I.moon}`));
    settingsView(view);
  }));
};

let routeSeq = 0;
export async function route() {
  if (!ctx.me || ctx.me.role === 'pending') return;
  const view = $('#view');
  if (!view) return;
  const [name = '', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const routes = { ...Object.fromEntries(Object.entries(isTutor() ? tutorRoutes : familyRoutes).filter(([key]) => !["groups","studio"].includes(key))), settings: settingsView };
  const catalogs = isTutor() || ctx.me.role==='student';
  const drillBank = name==='trainer' && (!params[0] || ['oge','ege'].includes(params[0]));
  const inBank = drillBank || name==='trainer' && (params[0]==='numbers'||/^\d/.test(params[0]));
  if(inBank && params[0]==='numbers')params.shift();
  const fn = catalogs && drillBank ? physicsBank : isLesson(name,params,ctx) ? lesson : catalogs && (name==='program'||inBank) ? directory : routes[name] || routes[''];
  const studentMode = ctx.me.role==='student';
  const section = {hw:'homework',lessons:'',theory:'videos',cards:'videos',materials:'videos',mock:'trainer',razminka:'trainer'};
  const navName = catalogs && name==="program" ? (isTutor()?"courses":"videos") : studentMode && Object.hasOwn(section,name) ? section[name] : routes[name] ? ({ student: 'students', hw: 'homework' }[name] ?? name) : '';
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === navName));
  // Каждый переход рисует в свой контейнер: запоздавший ответ прошлого раздела попадёт в отключённый
  // контейнер и не перерисует уже открытый раздел (гонка при быстром переключении).
  const my = ++routeSeq;
  const box = document.createElement('div');
  view.replaceChildren(box);
  mount(box, spinner());
  try {
    const tabs = studentMode && navName==='trainer' ? [['trainer','Каталог'],['trainer/practice','Практика'],['razminka','Тренировка'],['trainer/review','Повторение'],['mock','Пробники']] :
      studentMode && navName==='videos' ? [['videos','Уроки'],['theory','Теория'],['program','Программа'],['materials','Материалы']] :
      isTutor() && navName==='courses' ? [['courses','Управление'],['program','Программа'],['courses/editor','Темы курса']] :
      isTutor() && navName==='trainer' ? [['trainer','Каталог'],['trainer/bank','Задания и варианты']] : null;
    if(tabs){
      const current=name==='courses'&&params[0]==='editor'?'courses/editor':name==='trainer' && params[0]==='review'?'trainer/review':name==='trainer'&&!inBank?(isTutor()?'trainer/bank':'trainer/practice'):name==='cards'?'theory':name;
      mount(box,h`<nav class="mc-tabs">${tabs.map(([path,label])=>h`<a class="${path===current?'selected':''}" href="#/${path}">${label}</a>`)}</nav><div class="mc-body"></div>`);
      await fn(box.lastElementChild,params,ctx);
    }else await fn(box, params, ctx);
    if(name==='theory' && params[0] && params[0]!=='topic'){
      const tabs=box.querySelector('.tabs');
      if(tabs){
        const gallery=tabs.querySelector('a[href="#/theory"]');
        if(gallery) gallery.href='#/theory/gallery';
        tabs.insertAdjacentHTML('afterbegin','<a href="#/theory">Все темы</a>');
      }
    }
  } catch (e) {
    if (my !== routeSeq) return;
    console.error(e);
    mount(box, h`<div class="card error-card"><h2>Не удалось загрузить</h2><p class="muted">${e.message}</p>
      <button class="btn btn-soft" id="retry">Повторить</button></div>`);
    $('#retry', box).addEventListener('click', route);
  }
  if (my === routeSeq) { view.scrollTop = 0; window.scrollTo(0, 0); }
}
ctx.refresh = route;

window.addEventListener('hashchange', route);
start();
