(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fmt=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:2});
 document.querySelectorAll('.mc-cover').forEach((el,i)=>{
   const get=s=>el.querySelector(s), slider=get('[type=range]'), play=get('[type=button]');
   const move=(s,x,y)=>get(s).setAttribute('transform','translate('+x+' '+y+')');
   const path=(s,d)=>get(s).setAttribute('d',d);
   let frame,visible=false;
   function draw(t){
     const n=+slider.value;
     if(!i){
       const angle=n*Math.PI/180, vx=16*Math.cos(angle), vy=16*Math.sin(angle);
       const flight=vy/5, range=vx*flight, h=vy*vy/20;
       const x=42+13.5*range*t, y=218-13.5*4*h*t*(1-t);
       path('.arc','M42 218 Q'+(42+6.75*range)+' '+(218-27*h)+' '+(42+13.5*range)+' 218');
       move('.target',42+13.5*range,218);
       move('.ball',x,y);
       path('.velocity','M'+x+' '+y+' l'+(vx*3)+' '+(3*vy*(2*t-1)));
       get('.reading').textContent=fmt(range)+' м';
       get('label span').textContent=n+'°';
       get('small').textContent='Высота '+fmt(h)+' м · Время полёта '+fmt(flight)+' с';
     }else{
       // Two supporting strands shorten by half the free end displacement.
       const d=n*t, y=169-d/2, end=114+d;
       move('.load',270,y);
       move('.pull',330,end);
       path('.rope','M240 34 V'+y+' a30 30 0 0 0 60 0 V78 a30 30 0 0 1 60 0 V'+end);
       get('.mov').setAttribute('transform','rotate('+(-d*3/Math.PI)+')');
       get('.fixed').setAttribute('transform','rotate('+(d*6/Math.PI)+')');
       get('.reading').textContent=fmt(d/2)+' см';
       get('label span').textContent=n+' см';
       get('small').textContent='Груз 4 кг · Сила тяги 20 Н · Подъём '+fmt(n/2)+' см';
     }
   }
   function stop(){cancelAnimationFrame(frame);frame=0;draw(i?1:0.5)}
   function run(){
     stop();
     if(reduced.matches)return;
     const start=performance.now();
     function tick(now){
       const t=Math.max(0,Math.min(1,(now-start)/(i?1800:3200*Math.sin(+slider.value*Math.PI/180))));
       draw(t);
       if(t<1)frame=requestAnimationFrame(tick);
       else frame=0;
     }
     frame=requestAnimationFrame(tick);
   }
   slider.oninput=stop;
   play.onclick=()=>{if(reduced.matches){slider.value=slider.defaultValue;stop()}else run()};
   function setup(){stop();play.value=reduced.matches?'Сбросить':i?'Поднять':'Бросить'}
   setup();
   reduced.addEventListener?.('change',setup);
   if('IntersectionObserver' in window){
     const obs=new IntersectionObserver(([e])=>{
       if(e.intersectionRatio>=.55&&!visible){visible=true;run()}
       else if(!e.isIntersecting){visible=false;stop()}
     },{threshold:[0,.55]});
     obs.observe(el);
   }
 });
})();
