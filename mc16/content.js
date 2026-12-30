const key='mamchuck.studio.167';
export const fields=[
 ['headline','Заголовок','.l-hero-text h1',70],
 ['accent','Выделенная часть','.l-hero-text .l-accent',50],
 ['intro','Описание','.l-hero-text .l-lead',420],
 ['cta','Кнопка диагностики','.l-cta-text',42],
 ['topic','Предмет в примере','.l-preview-head .l-badge',30],
 ['teacher','Имя преподавателя','#about h2',60],
 ['bio','Знакомство','#about .copy14 p:first-of-type',540],
 ['method','Как проходят занятия','#about .copy14 p:nth-of-type(2)',540],
 ['format','Заголовок тарифов','#price > h2',48],
 ['price','Подпись под тарифами','#price .n-price-note',240]
];
const leading=k=>['headline','format','price'].includes(k);
export function values(doc){
 return Object.fromEntries(fields.map(([k,,selector])=>{
   const el=doc.querySelector(selector);
   return [k,(leading(k)?el.firstChild:el).textContent.trim()];
 }));
}
export function read(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function save(data){localStorage.setItem(key,JSON.stringify(data))}
export function apply(doc,data){
 for(const [k,,selector,max] of fields){
  if(typeof data[k]!=='string'||data[k].length>max)continue;
  for(const node of doc.querySelectorAll(selector)){
   if(leading(k))node.firstChild.textContent=data[k]+' ';
   else node.textContent=data[k];
  }
 }
 if(/^#[a-f0-9]{6}$/i.test(data.color))doc.querySelector('.l-hero-text .l-accent').style.color=data.color;
 const total=Number(data.total),score=Number(data.score);
 if(Number.isInteger(total)&&total>=1&&total<=20&&Number.isInteger(score)&&score>=0&&score<=total){
  const cells=doc.querySelector('.l-cells'),ring=doc.querySelector('.l-ring');
  doc.querySelector('.l-preview-score b').textContent=score+' из '+total;
  ring.style.setProperty('--fill',100*score/total+'%');
  const percent=total!==10||score!==7;
  ring.querySelector('b').textContent=percent?Math.round(100*score/total)+'%':'4';
  ring.querySelector('b').style.fontSize=percent?'32px':'';
  ring.querySelector('small').textContent=percent?'верно':'прогноз';
  const base=[6,8,9,10,12,13,15,16,17,18];
  cells.replaceChildren(...Array.from({length:total},(_,i)=>{
   const cell=doc.createElement('i');
   cell.textContent=percent?i+1:base[i];
   cell.className=(percent?i<score:![2,5,9].includes(i))?'ok':'bad';
   return cell;
  }));
 }
}
if(document.querySelector('.l-hero-text')){
 const original=values(document);
 const sync=()=>apply(document,{...original,...read()});
 sync();
 addEventListener('storage',e=>{if(e.key===key)sync()});
 addEventListener('pageshow',sync);
}
