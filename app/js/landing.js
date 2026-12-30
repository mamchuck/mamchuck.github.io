import {pricesPanel} from './showcase.js?v=150';
import {h,mount,toast} from './ui.js?v=202611091430';
import {fields,values,read,save,apply} from '../../mc16/content.js';

export async function studio(view,params,ctx){
 if(ctx.me.role!=='tutor'||!ctx.api.demo)return;
 mount(view,h`<p role="status">Загружаем главную страницу…</p>`);
 try{
  const res=await fetch('/',{cache:'no-store'});
  if(!res.ok)throw Error();
  const page=new DOMParser().parseFromString(await res.text(),'text/html');
  const base=values(page);
  const [score,total]=page.querySelector('.l-preview-score b').textContent.match(/\d+/g);
  Object.assign(base,{score,total});
  const data={...base,...read()};
  // The actual landing document is the only preview template.
  page.querySelectorAll('script:not([src]),script[src*="content.js"],script[src*="metrika.js"]').forEach(n=>n.remove());
  for(const el of page.querySelectorAll('[src],[href]')){
    const name=el.hasAttribute('src')?'src':'href',path=el.getAttribute(name);
    if(!path.startsWith('#'))el.setAttribute(name,new URL(path,location.origin+'/').href);
    if(el.tagName==='A'&&!path.startsWith('#')){el.target='_blank';el.rel='noopener'}
  }
  if(document.documentElement.dataset.theme)page.documentElement.dataset.theme=document.documentElement.dataset.theme;
  if(!view.isConnected)return;
  mount(view,h`<div class="studio167">
   <div class="heading167"><h1>Лендинг</h1><a class="btn btn-soft" href="/" target="_blank" rel="noopener">Открыть сайт ↗</a></div>
   <p class="muted">Предпросмотр главной страницы. Сохранённые изменения видны только в этом браузере.</p>
   <div class="bar167"><div>${[[1280,'Компьютер'],[390,'Телефон']].map(([n,label])=>h`<button class="btn btn-soft" data-width="${n}">${label}</button>`)}</div>
   <select aria-label="Раздел предпросмотра">${[['.l-hero','Первый экран'],['#bank','Банк задач'],['#how','Как проходит'],['#platform','Платформа'],['#about','Преподаватель'],['#price','Тарифы'],['#faq','Вопросы']].map(([sel,label])=>h`<option value="${sel}">${label}</option>`)}</select></div>
   <div class="layout167"><aside>
    <div class="card" data-rates></div><form class="card stack" data-copy>
    ${fields.map(([k,label,,max])=>h`<label class="field"><span>${label}</span>${max>100?h`<textarea required name="${k}" maxlength="${max}" rows="5">${data[k]}</textarea>`:h`<input required name="${k}" maxlength="${max}" value="${data[k]}">`}</label>`)}
    <label class="field"><span>Цвет выделения</span><input type="color" name="color" value="${data.color||'#459fe3'}"></label>
    ${[['score','Решено верно'],['total','Всего задач']].map(([k,label])=>h`<label class="field"><span>${label}</span><input type="number" required min="${k==='total'?1:0}" max="20" name="${k}" value="${data[k]}"></label>`)}
    <button class="btn btn-primary">Сохранить текст и оформление</button><button type="button" class="btn btn-soft" data-reset>Вернуть исходный вид</button>
    </form>
   </aside><div class="stage167"><iframe title="Предпросмотр главной страницы"></iframe></div></div></div>`);
  const frame=view.querySelector('iframe'),stage=frame.parentElement,form=view.querySelector('[data-copy]'),menu=view.querySelector('select');
  let width=innerWidth<900?390:1280,doc;
  function fit(){
   const scale=Math.min(1,stage.clientWidth/width);
   if(!scale)return;
   frame.style.width=width+'px';
   frame.style.height=Math.round(stage.clientHeight/scale)+'px';
   frame.style.transform='scale('+scale+')';
   frame.style.left=Math.max(0,(stage.clientWidth-width*scale)/2)+'px';
   view.querySelectorAll('[data-width]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.width===width)));
  }
  const obs=new ResizeObserver(()=>frame.isConnected?fit():obs.disconnect());
  obs.observe(stage);
  view.querySelectorAll('[data-width]').forEach(b=>b.onclick=()=>{width=+b.dataset.width;fit()});
  const jump=sel=>{
   menu.value=sel;
   if(!doc)return;
   doc.querySelector('dialog[open]')?.close();
   if(sel==='.l-hero')frame.contentWindow.scrollTo(0,0);
   else doc.querySelector(sel)?.scrollIntoView({block:'start'});
  };
  menu.onchange=()=>jump(menu.value);
  const update=()=>{
    const draft=Object.fromEntries(new FormData(form));
    form.elements.score.max=draft.total||20;
    if(doc)apply(doc,draft);
    return draft;
  };
  form.oninput=update;
  form.onfocusin=e=>{
   const name=e.target.name;
   if(name)jump(['teacher','bio','method'].includes(name)?'#about':['format','price'].includes(name)?'#price':'.l-hero');
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const draft=update();
   if(!form.reportValidity()||Object.values(draft).some(v=>!v.trim()))return toast('Заполните все поля','error');
   try{save(Object.fromEntries(Object.entries(draft).filter(([k,v])=>v!==base[k])));toast('Сохранено в этом браузере')}
   catch{toast('Браузер блокирует сохранение','error')}
  };
  view.querySelector('[data-reset]').onclick=()=>{for(const k in base)form.elements[k].value=base[k];update();jump('.l-hero')};
  pricesPanel(view,ctx,ok=>{
   if(ok){frame.contentWindow.dispatchEvent(new frame.contentWindow.Event('rates167'));if(!doc?.querySelector('dialog[open]'))jump('#price')}
   toast(ok?'Цены сохранены в этом браузере':'Не удалось сохранить цены',ok?'success':'error');
  });
  const prices=view.querySelector('[data-rates]');
  prices.querySelector('details').open=false;
  prices.querySelector('details').ontoggle=e=>{if(e.target.open)jump('#price')};
  prices.onfocusin=()=>{if(!doc?.querySelector('dialog[open]'))jump('#price')};
  frame.onload=()=>{
   doc=frame.contentDocument;
   if(!doc?.querySelector('.l-hero-text'))return;
   const rgb=frame.contentWindow.getComputedStyle(doc.querySelector('.l-hero-text .l-accent')).color.match(/\d+/g);
   base.color='#'+rgb.slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('');
   if(!data.color)form.elements.color.value=base.color;
   doc.addEventListener('click',e=>{
    const ref=e.target.closest('a')?.getAttribute('href');
    if(ref?.startsWith('#')){e.preventDefault();doc.getElementById(ref.slice(1))?.scrollIntoView()}
   });
   fit();update();jump(menu.value);
  };
  fit();
  frame.srcdoc='<!doctype html>'+page.documentElement.outerHTML;
 }catch{
  mount(view,h`<section class="card">Не удалось загрузить превью. <a href="/" target="_blank" rel="noopener">Открыть главную ↗</a> <button class="btn btn-soft">Повторить</button></section>`);
  view.querySelector('button').onclick=()=>studio(view,params,ctx);
 }
}
