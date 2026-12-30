// Тренировка навыков (/razminka/): генераторы заданий. Каждый навык — gen(lvl) → { q, a | choices, show }:
//   q       — условие (HTML из наших же шаблонов, не из ввода пользователя);
//   a       — числовой ответ (ввод), сравнивается по значению: 0,75 = 3/4;
//   choices — 4 варианта (HTML), верный — choices[ok];
//   show    — как показать правильный ответ в разборе.
// lvl 0…2 растёт по ходу раунда (5 и 12 верных).

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const MINUS = '−';
export const fmt = (x) => {
  const s = Number.isInteger(x) ? String(x) : String(+x.toFixed(6));
  return s.replace('.', ',').replace('-', MINUS);
};
const sgn = (x) => (x < 0 ? `(${fmt(x)})` : fmt(x));               // отрицательное в скобках: 5 · (−3)
const frac = (n, d) => { const g = gcd(n, d) || 1; let a = n / g, b = d / g; if (b < 0) { a = -a; b = -b; } return [a, b]; };
const fracStr = ([n, d]) => (d === 1 ? fmt(n) : `${n < 0 ? MINUS : ''}${Math.abs(n)}/${d}`);
const fracHtml = ([n, d]) => (d === 1 ? fmt(n) : `${n < 0 ? MINUS : ''}<span class="fr"><span>${Math.abs(n)}</span><span>${d}</span></span>`);

// 4 варианта: верный + 3 разных неверных
function choice(q, right, wrong, show) {
  const uniq = [...new Set(wrong.filter((w) => w !== right))].slice(0, 3);
  const all = shuffle([right, ...uniq]);
  return { q, choices: all, ok: all.indexOf(right), show: show ?? right };
}

// ============================================================ Физика: библиотека формул «одночленов» L = Π fᵢ^eᵢ
// [символ, показатель, константа?] — константы (g, π, числа) никогда не спрашиваем
const F = [
  { L: 'F', n: 'сила (второй закон Ньютона)', r: [['m', 1], ['a', 1]], ex: 'oge' },
  { L: 'p', n: 'давление', r: [['F', 1], ['S', -1]], ex: 'oge' },
  { L: 'p', n: 'давление жидкости', r: [['ρ', 1], ['g', 1, 1], ['h', 1]], ex: 'oge' },
  { L: 'ρ', n: 'плотность', r: [['m', 1], ['V', -1]], ex: 'oge' },
  { L: 'v', n: 'скорость', r: [['s', 1], ['t', -1]], ex: 'oge' },
  { L: 'F<sub>А</sub>', n: 'сила Архимеда', r: [['ρ<sub>ж</sub>', 1], ['g', 1, 1], ['V', 1]], ex: 'oge' },
  { L: 'A', n: 'механическая работа', r: [['F', 1], ['s', 1]], ex: 'oge' },
  { L: 'N', n: 'мощность', r: [['A', 1], ['t', -1]], ex: 'oge' },
  { L: 'E<sub>к</sub>', n: 'кинетическая энергия', r: [['m', 1], ['v', 2], ['2', -1, 1]], ex: 'oge', hard: 1 },
  { L: 'E<sub>п</sub>', n: 'потенциальная энергия', r: [['m', 1], ['g', 1, 1], ['h', 1]], ex: 'oge' },
  { L: 'Q', n: 'теплота при нагревании', r: [['c', 1], ['m', 1], ['Δt', 1]], ex: 'oge' },
  { L: 'Q', n: 'теплота при плавлении', r: [['λ', 1], ['m', 1]], ex: 'oge' },
  { L: 'Q', n: 'теплота при парообразовании', r: [['L', 1], ['m', 1]], ex: 'oge' },
  { L: 'Q', n: 'теплота при сгорании топлива', r: [['q', 1], ['m', 1]], ex: 'oge' },
  { L: 'I', n: 'сила тока (закон Ома)', r: [['U', 1], ['R', -1]], ex: 'oge' },
  { L: 'P', n: 'мощность тока', r: [['U', 1], ['I', 1]], ex: 'oge' },
  { L: 'Q', n: 'закон Джоуля — Ленца', r: [['I', 2], ['R', 1], ['t', 1]], ex: 'oge', hard: 1 },
  { L: 'R', n: 'сопротивление проводника', r: [['ρ', 1], ['l', 1], ['S', -1]], ex: 'oge' },
  { L: 'F<sub>упр</sub>', n: 'сила упругости', r: [['k', 1], ['x', 1]], ex: 'oge' },
  { L: 'p', n: 'импульс', r: [['m', 1], ['v', 1]], ex: 'oge' },
  { L: 'v', n: 'скорость волны', r: [['λ', 1], ['ν', 1]], ex: 'oge' },
  { L: 'I', n: 'сила тока через заряд', r: [['q', 1], ['t', -1]], ex: 'oge' },
  { L: 'F', n: 'закон всемирного тяготения', r: [['G', 1, 1], ['m<sub>1</sub>', 1], ['m<sub>2</sub>', 1], ['r', -2]], ex: 'both', hard: 1 },
  { L: 'a', n: 'центростремительное ускорение', r: [['v', 2], ['R', -1]], ex: 'both', hard: 1 },
  { L: 'p', n: 'уравнение Менделеева — Клапейрона', r: [['ν', 1], ['R', 1, 1], ['T', 1], ['V', -1]], ex: 'ege' },
  { L: 'F', n: 'закон Кулона', r: [['k', 1, 1], ['q<sub>1</sub>', 1], ['q<sub>2</sub>', 1], ['r', -2]], ex: 'ege', hard: 1 },
  { L: 'E', n: 'энергия фотона', r: [['h', 1, 1], ['ν', 1]], ex: 'ege' },
  { L: 'F<sub>Л</sub>', n: 'сила Лоренца', r: [['q', 1], ['v', 1], ['B', 1]], ex: 'ege' },
  { L: 'T', n: 'период математического маятника', r: [['2', 1, 1], ['π', 1, 1], ['l', 0.5], ['g', -0.5, 1]], ex: 'both', hard: 1 },
  { L: 'C', n: 'ёмкость конденсатора', r: [['q', 1], ['U', -1]], ex: 'ege' },
  { L: 'W', n: 'энергия конденсатора', r: [['C', 1], ['U', 2], ['2', -1, 1]], ex: 'ege', hard: 1 },
];

const SUP = { 2: '²', 3: '³', 4: '⁴' };
// Одночлен {символ: показатель} → HTML: числа отдельно, дробь, корень для показателей ±1/2
function mono(ex) {
  let numV = 1, denV = 1; const num = [], den = [], rn = [], rd = [];
  for (const [s, e] of ex) {
    if (!e) continue;
    if (/^\d+$/.test(s)) { const v = (+s) ** Math.abs(e); if (Number.isInteger(v)) { if (e > 0) numV *= v; else denV *= v; continue; } }
    const half = !Number.isInteger(e), k = Math.abs(half ? e * 2 : e);
    const t = s + (k > 1 ? SUP[k] : '');
    const arr = half ? (e > 0 ? rn : rd) : (e > 0 ? num : den);
    if (/^\d/.test(t)) arr.unshift(t); else arr.push(t);                     // число впереди: 2W, а не W2
  }
  const g = gcd(numV, denV); numV /= g; denV /= g;
  const side = (v, arr) => (v !== 1 ? String(v) : '') + arr.join('');
  const fr = (n, d) => (d ? `<span class="fr"><span>${n || '1'}</span><span>${d}</span></span>` : n || '1');
  const main = fr(side(numV, num), side(denV, den));
  const root = rn.length || rd.length ? `<span class="sq">√<span>${fr(rn.join(''), rd.join(''))}</span></span>` : '';
  return main === '1' && root ? root : main + root;
}
const key = (ex) => ex.filter(([, e]) => e).map(([s, e]) => s + e).sort().join('|');

// Выразить t из L = Π: t^eₜ = L · Π fᵢ^(−eᵢ)  →  t = (…)^(1/eₜ)
function solveFor(f, t) {
  const et = f.r.find(([s]) => s === t)[1];
  return [[f.L, 1 / et], ...f.r.filter(([s]) => s !== t).map(([s, e]) => [s, -e / et])];
}
const formulaHtml = (f) => `${f.L} = ${mono(f.r)}`;

const derive = (lvl) => {
  const pool = F.filter((f) => (lvl === 0 ? !f.hard && f.ex !== 'ege' : true));
  const f = pick(pool);
  const t = pick(f.r.filter(([, , c]) => !c))[0];
  const right = solveFor(f, t);
  const wr = [];
  wr.push(right.map(([s, e]) => [s, -e]));                                              // перевернули дробь
  for (let i = 0; i < right.length; i++) wr.push(right.map(([s, e], j) => [s, i === j ? -e : e]));   // один множитель «не туда»
  wr.push(right.map(([s, e]) => [s, Math.abs(e)]));                                       // всё перемножили
  if (right.some(([, e]) => !Number.isInteger(e))) wr.push(right.map(([s, e]) => [s, e * 2]));      // забыли корень
  else if (right.some(([, e]) => Math.abs(e) === 0.5 || Math.abs(e) === 2)) wr.push(right.map(([s, e]) => [s, e / 2]));
  const seen = new Set([key(right)]);
  const wrong = shuffle(wr).filter((w) => { const k = key(w); if (seen.has(k)) return false; seen.add(k); return true; }).map((w) => `${t} = ${mono(w)}`);
  return choice(`Из формулы <b>${formulaHtml(f)}</b> выразите <b>${t}</b>`, `${t} = ${mono(right)}`, wrong);
};

const whatIs = (lvl) => {
  const pool = F.filter((f) => (lvl === 0 ? f.ex !== 'ege' : true));
  const f = pick(pool);
  const others = shuffle(F.filter((g) => g.n !== f.n && (g.L === f.L || Math.random() < 0.4))).map((g) => g.n);
  return choice(`${mono(f.r)} — это…`, f.n, others, `${f.n}: ${formulaHtml(f)}`);
};

const UNITS = [
  ['сила', 'Н'], ['работа', 'Дж'], ['мощность', 'Вт'], ['давление', 'Па'], ['сила тока', 'А'], ['напряжение', 'В'], ['сопротивление', 'Ом'],
  ['электрический заряд', 'Кл'], ['частота', 'Гц'], ['количество теплоты', 'Дж'], ['удельная теплоёмкость', 'Дж/(кг·°C)'],
  ['удельная теплота плавления', 'Дж/кг'], ['плотность', 'кг/м³'], ['импульс', 'кг·м/с'], ['ускорение', 'м/с²'], ['жёсткость пружины', 'Н/м'],
  ['удельное сопротивление', 'Ом·мм²/м'], ['оптическая сила линзы', 'дптр'], ['период колебаний', 'с'],
  ['электроёмкость', 'Ф', 'ege'], ['индуктивность', 'Гн', 'ege'], ['магнитная индукция', 'Тл', 'ege'], ['магнитный поток', 'Вб', 'ege'],
  ['количество вещества', 'моль', 'ege'], ['абсолютная температура', 'К', 'ege'],
];
const BASE = [['Н', 'кг·м/с²'], ['Дж', 'кг·м²/с²'], ['Вт', 'кг·м²/с³'], ['Па', 'кг/(м·с²)'], ['Дж', 'Н·м'], ['Вт', 'Дж/с'], ['Па', 'Н/м²'], ['Кл', 'А·с'], ['Ом', 'В/А']];
const units = (lvl) => {
  const pool = UNITS.filter((u) => lvl > 0 || !u[2]);
  if (lvl === 2 && Math.random() < 0.5) {
    const [u, b] = pick(BASE);
    return choice(`1 ${u} = ?`, b, shuffle(BASE.filter((x) => x[0] !== u).map((x) => x[1])));
  }
  const [name, u] = pick(pool);
  if (Math.random() < 0.35 && pool.filter((x) => x[1] === u).length === 1) {
    return choice(`Что измеряется в «${u}»?`, name, shuffle(pool.filter((x) => x[1] !== u)).map((x) => x[0]));
  }
  return choice(`В чём измеряется ${name}?`, u, shuffle(pool.filter((x) => x[1] !== u)).map((x) => x[1]));
};

const CONV = [
  // [единица, множитель к базовой, базовая]
  ['мА', 1e-3, 'А'], ['кВт', 1e3, 'Вт'], ['МДж', 1e6, 'Дж'], ['кПа', 1e3, 'Па'], ['см', 1e-2, 'м'], ['мм', 1e-3, 'м'], ['км', 1e3, 'м'],
  ['г', 1e-3, 'кг'], ['т', 1e3, 'кг'], ['мин', 60, 'с'], ['ч', 3600, 'с'], ['л', 1e-3, 'м³'], ['см²', 1e-4, 'м²'], ['кОм', 1e3, 'Ом'], ['мВ', 1e-3, 'В'], ['МВт', 1e6, 'Вт'],
];
const conv = (lvl) => {
  if (Math.random() < 0.3) {
    const v = pick([18, 36, 54, 72, 90, 108, 144, 180]);
    return Math.random() < 0.6 ? { q: `${v} км/ч = ? м/с`, a: v / 3.6 } : { q: `${v / 3.6} м/с = ? км/ч`, a: v };
  }
  const [u, k, b] = pick(lvl === 0 ? CONV.slice(0, 11) : CONV);
  const x = k >= 1 ? pick([1.5, 2, 2.5, 3, 4, 5, 0.5, 12]) : pick([5, 20, 50, 200, 250, 500, 1500, 2500]);
  const val = +(x * k).toPrecision(10);
  return Math.random() < (lvl === 2 ? 0.5 : 0.2) && val >= 1e-3
    ? { q: `${fmt(val)} ${b} = ? ${u}`, a: x } : { q: `${fmt(x)} ${u} = ? ${b}`, a: val };
};

// ============================================================ Каталог
export const SKILLS = [
  { id: 'derive', s: 'phys', ex: ['ОГЭ', 'ЕГЭ'], ico: '⇄', t: 'Выведи формулу', d: 'Выразить величину из формулы', gen: derive, choice: 1 },
  { id: 'what', s: 'phys', ex: ['ОГЭ', 'ЕГЭ'], ico: 'ƒ', t: 'Узнай формулу', d: 'Что считается по этой формуле', gen: whatIs, choice: 1 },
  { id: 'units', s: 'phys', ex: ['ОГЭ', 'ЕГЭ'], ico: 'Дж', t: 'Единицы СИ', d: 'В чём измеряется и через основные', gen: units, choice: 1 },
  { id: 'conv', s: 'phys', ex: ['ОГЭ', 'ЕГЭ'], ico: '⇆', t: 'Перевод единиц', d: 'км/ч ↔ м/с, мА, кВт, см², литры', gen: conv },
];

// Проверка числового ответа: «0,75», «3/4», «−2», «1 500»
export function parseAns(s) {
  const t = String(s).trim().replace(/[−–—]/g, '-').replace(/\s/g, '').replace(',', '.');
  const m = /^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/.exec(t);
  if (m) return +m[2] ? +m[1] / +m[2] : NaN;
  return t === '' || !/^-?(\d+\.?\d*|\.\d+)$/.test(t) ? NaN : +t;
}
export const same = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
