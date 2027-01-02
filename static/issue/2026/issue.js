const L=[...document.querySelectorAll('.bar a')];const S=L.map(a=>document.querySelector(a.hash));function f(){let i=0;S.forEach((s,n)=>{if(s.getBoundingClientRect().top<innerHeight*.4)i=n});L.forEach((a,n)=>{a.classList.toggle('on',n==i);n==i?(a.getAttribute('aria-current')||(a.parentNode.scrollLeft=a.offsetLeft-a.parentNode.offsetLeft-20),a.setAttribute('aria-current','true')):a.removeAttribute('aria-current')})}addEventListener('scroll',f,{passive:true});f();
(()=>{const b=document.getElementById('toletter');let from=null,to=null,seen=false;const hide=()=>{b.hidden=true;from=to=null;seen=false};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.target!==to)return;if(e.isIntersecting)seen=true;else if(seen)hide()}));
document.querySelectorAll('.ltr a[href^="#"]').forEach(a=>{const t=document.querySelector(a.getAttribute('href'));io.observe(t);a.addEventListener('click',()=>{from=a;to=t;seen=false;b.hidden=false})});
b.addEventListener('click',()=>{const a=from;hide();if(a){a.scrollIntoView({block:'center'});a.focus({preventScroll:true})}})})();
(()=>{const n=document.querySelector('.bar'),b=document.getElementById('secbtn'),c=document.getElementById('secnow'),w=n.querySelector('.wrap'),L=[...w.querySelectorAll('a')];n.classList.add('menu');
const set=o=>{b.setAttribute('aria-expanded',o);n.classList.toggle('open',o)},now=()=>{const a=L.find(x=>x.classList.contains('on'))||L[0];if(c.textContent!=a.textContent)c.textContent=a.textContent};
b.addEventListener('click',()=>{const o=b.getAttribute('aria-expanded')!='true';set(o)});
L.forEach(a=>a.addEventListener('click',()=>set(false)));
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&n.classList.contains('open')){set(false);b.focus()}});
document.addEventListener('click',e=>{if(!n.contains(e.target))set(false)});
n.addEventListener('focusout',e=>{if(e.relatedTarget&&!n.contains(e.relatedTarget))set(false)});
new MutationObserver(now).observe(w,{subtree:true,attributes:true,attributeFilter:['class']});now()})();
/* The house in the letter turns its lights on when the blog's Sky is
   night (same sunset and sunrise math as the theme's head.html). Sky
   off on the blog means it stays day here too. */
(()=>{const r=document.querySelector('.ltr .season-ridge');if(!r)return;
const sun=()=>{const d=new Date(),q=Math.PI/180,tz=-d.getTimezoneOffset(),lon=tz/4,lat=38,n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),g=2*Math.PI/365*(n-1),
eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
e=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
c=Math.cos(90.833*q)/(Math.cos(lat*q)*Math.cos(e))-Math.tan(lat*q)*Math.tan(e);if(c>1||c<-1)return[360,1080];const h=Math.acos(c)/q;return[720-4*(lon+h)-eq+tz,720-4*(lon-h)-eq+tz]};
const go=()=>{let off=false;try{off=localStorage.getItem('tgo-sky')==='off'}catch(e){}const d=new Date(),m=d.getHours()*60+d.getMinutes(),[a,b]=sun();r.classList.toggle('rl',!off&&(m>=b||m<=a))};go();setInterval(go,60000)})();

;(()=>{document.querySelectorAll('.bar a[href^="#"],.contents a[href^="#"],.ltr a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{const t=document.querySelector(a.getAttribute('href')),h=t&&t.querySelector('h2');if(h){h.tabIndex=-1;setTimeout(()=>h.focus({preventScroll:true}),60)}}))})();
;(()=>{const b=document.getElementById('copylink');if(b)b.addEventListener('click',()=>{const s=b.querySelector('span'),ok=()=>{s.textContent='Link copied';setTimeout(()=>s.textContent='Copy link',2500)};navigator.clipboard?navigator.clipboard.writeText(b.dataset.url).then(ok,()=>prompt('Copy this link:',b.dataset.url)):prompt('Copy this link:',b.dataset.url)})
/* Micro.blog's reply box comes without a name for screen readers */
const r=document.getElementById('replies');if(r)new MutationObserver(()=>r.querySelectorAll('textarea:not([aria-label])').forEach(t=>t.setAttribute('aria-label','Write a reply'))).observe(r,{childList:true,subtree:true})})();
