(()=>{
 const box=document.querySelector('#mc-compare');
 const courses=[...document.querySelectorAll('#price .mc-item')];
 const defaults=[2500,4990,10990];
 const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽';
 function rates(i){
   try {
     const saved=JSON.parse(localStorage.getItem('mc15-rates'));
     return defaults.map((v,j)=>{
       const n=Number(saved['p'+(1-i)+j]);
       return Number.isInteger(n)&&n>0&&n<=999999?n:v;
     });
   } catch { return defaults; }
 }
 let selected;
 function sync(){
   if(selected!==undefined)box.querySelectorAll(".mc-mode").forEach((plan,j)=>plan.querySelector("output").textContent=money(rates(selected)[j]));
   courses.forEach((card,i)=>card.querySelector('output').textContent=money(Math.min(...rates(i))));
 }
 courses.forEach((card,i)=>card.querySelector('button').onclick=()=>{
   selected=i;
   box.querySelector('header span').textContent=card.dataset.course;
   box.querySelectorAll('.mc-mode').forEach((plan,j)=>{
     plan.querySelector('output').textContent=money(rates(i)[j]);
     plan.querySelector('a').href='https://t.me/mamchuck_bot?start='+card.dataset.code+'_'+['solo','group','mentor'][j];
   });
   box.showModal();
   box.scrollTop=0;
 });
 box.querySelector('button').onclick=()=>box.close();
 box.onclick=e=>{
   const r=box.getBoundingClientRect();
   if(e.target===box&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))box.close();
 };
 sync();
 addEventListener('rates167',sync);
 addEventListener('storage',sync);
 addEventListener('pageshow',sync);
})();
