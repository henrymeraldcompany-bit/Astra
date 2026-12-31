'use strict';
// Geometry is original. Scenes are scrubbed by scroll position, not an autoplay video.
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
const phaseNames=['Groundworks','First lift','Core & shell','Topping out','Envelope','Handover'], phaseDays=[1,112,244,376,508,640];
const phaseCopy=['The footprint is set out and the first foundations are formed.','Columns rise from the foundations and the first slabs take shape.','The concrete core and exposed floor plates climb together.','The upper frame reaches its stepped roofline.','Glazing and façade panels close in the lower levels.','The envelope is complete. Select a floor to step inside.'];
const roomNames=['Raw shell','First fix','Finish work','Furnished'];
const motion=matchMedia('(prefers-reduced-motion: reduce)'), reduced=()=>motion.matches;
const hero=$('#top'),services=$('#services'),project=$('#project'),fit=$('#fitout'),road=$('.road-stage'),truck=$('#tractor'),rail=$('.rail'),portal=$('.portal'),rooms=$$('#scrollRoom img'),plates=$$('.plate-frame');
const menu=$('.menu'), mobile=$('#mobileNav');function closeMenu(){menu.setAttribute('aria-expanded','false');mobile.hidden=true}
menu.addEventListener('click',()=>{mobile.hidden=!mobile.hidden;menu.setAttribute('aria-expanded',String(!mobile.hidden))});
mobile.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mobile.hidden){closeMenu();menu.focus()}});
function loadImages(el){el.querySelectorAll('img[data-src]').forEach(i=>{i.src=i.dataset.src;delete i.dataset.src})}
if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){loadImages(e.target);io.unobserve(e.target)}}),{rootMargin:'65% 0px'});[project,fit,$('#fleet')].forEach(el=>io.observe(el))}else [project,fit,$('#fleet')].forEach(loadImages);
const phaseButtons=$$('#ticks button'), serviceButtons=$$('#serviceSteps button'), fitButtons=$$('#fitTabs button'), roomButtons=$$('#roomTabs button');const timeline=$('#timeline'), floors=$('#floors'),floorSelect=$('#floor'),hoverTag=$('.floor-hover');
let lastDay=0,lastPhase=-1,chosenFloor=7,timer=0,timelineLock=null,roomLock=null,prevFit=-1,prevService=-1;
function opacity(el,v){const p=String(Math.round(v*1000)/1000);if(el.style.opacity!==p)el.style.opacity=p}
function setDay(initial){
 const day=Math.round(cap(initial,1,640));if(day===lastDay)return;lastDay=day;
 let i=0;while(i<5&&day>=phaseDays[i+1])i++;const t=i===5?0:(day-phaseDays[i])/(phaseDays[i+1]-phaseDays[i]);
 const blend=smooth(cap((t-.4)/.6));plates.forEach((el,k)=>opacity(el,k===i?1:k===i+1?blend:0));$('#day').value=String(day).padStart(3,'0');timeline.value=day;
 const label=i<5&&blend>=.63?i+1:i;if(label!==lastPhase){lastPhase=label;$('#phaseName').textContent=phaseNames[label];$('#phaseCopy').textContent=phaseCopy[label];phaseButtons.forEach((b,k)=>b.setAttribute('aria-current',String(k===label)))}
 timeline.setAttribute('aria-valuetext','Day '+day+', '+phaseNames[label]);const ready=i===5||i===4&&blend>.86;floors.classList.toggle('ready',ready);floors.setAttribute('aria-hidden',String(!ready));floors.querySelectorAll('g').forEach(g=>g.setAttribute('tabindex',ready?'0':'-1'));if(!ready)hoverTag.hidden=true;
}
function lockDay(day){timelineLock=scrollY;loadImages(project);setDay(day)}
timeline.addEventListener('input',()=>lockDay(+timeline.value));phaseButtons.forEach((b,i)=>b.addEventListener('click',()=>lockDay(phaseDays[i])));
const ns='http://www.w3.org/2000/svg';function node(n,a){const e=document.createElementNS(ns,n);Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v));return e}
// Project the front and east faces of each storey through the plate's actual ortho camera.
function proj(x,y,z){const dx=33,dy=-60,dz=14.7,L=Math.hypot(dx,dy),D=Math.hypot(L,dz);return [500+(x*(-dy/L)+y*dx/L)*1000/49,410-(x*(-dx*dz/(L*D))+y*(-dy*dz/(L*D))+(z-13.3)*L/D)*1000/49].map(v=>v.toFixed(2)).join(',')}
function showTag(n){hoverTag.textContent='Level '+String(n).padStart(2,'0')+' ↗';hoverTag.hidden=false}
function selectFloor(n){chosenFloor=cap(n,1,15);floorSelect.value=String(chosenFloor);floors.querySelectorAll('g').forEach(g=>g.classList.toggle('selected',+g.dataset.level===chosenFloor))}
for(let j=0;j<15;j++){const n=j+1,w=j<11?13.8:12.15,d=j<9?9.7:8.55,lo=j*1.88+.25,hi=lo+1.86;const g=node('g',{role:'button','aria-label':'Explore level '+n,'data-level':n,tabindex:-1});for(const [x1,y1,x2,y2] of [[-w/2,-d/2,w/2,-d/2],[w/2,-d/2,w/2,d/2]])g.append(node('polygon',{points:[proj(x1,y1,lo),proj(x2,y2,lo),proj(x2,y2,hi),proj(x1,y1,hi)].join(' ')}));
 g.addEventListener('mouseenter',()=>showTag(n));g.addEventListener('mouseleave',()=>hoverTag.hidden=true);g.addEventListener('focus',()=>showTag(n));g.addEventListener('blur',()=>hoverTag.hidden=true);g.addEventListener('click',()=>{if(floors.classList.contains('ready'))openRoom(n,g)});g.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();openRoom(n,g)}});floors.append(g)}
floorSelect.addEventListener('change',()=>selectFloor(+floorSelect.value));selectFloor(7);
function drawRoom(images,buttons,v){
 let i=Math.floor(cap(v,0,3)),t=smooth(cap(v-i));images.forEach((el,k)=>opacity(el,k===i?1:k===i+1?t:0));const selected=t>=.5?Math.min(3,i+1):i;buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===selected)));return selected
}
fitButtons.forEach((b,i)=>b.addEventListener('click',()=>{loadImages(fit);roomLock=scrollY;drawRoom(rooms,fitButtons,i)}));
const interior=$('#interiorDialog'),brief=$('#briefDialog'),dialogImgs=$$('#dialogRoom img');let returnFocus=null,modalHash=false;
function interiorPhase(i){const k=drawRoom(dialogImgs,roomButtons,i);$('#roomPhaseText').textContent='STAGE 0'+(k+1)+' / '+roomNames[k].toUpperCase()}
roomButtons.forEach((b,i)=>b.addEventListener('click',()=>interiorPhase(i)));
function openRoom(n,origin,link=true){closeMenu();selectFloor(n);loadImages(interior);returnFocus=origin||$('#enterFloor');$('#roomTitle').textContent='Level '+String(chosenFloor).padStart(2,'0');interiorPhase(0);if(!interior.open)interior.showModal();interior.querySelector('[data-close]').focus();if(link){history.pushState({astraFloor:chosenFloor},'', '#level-'+String(chosenFloor).padStart(2,'0'));modalHash=true}}
function closeRoom(){if(modalHash&&history.state&&history.state.astraFloor){history.back();return}if(interior.open)interior.close();if(/^#level-/.test(location.hash))history.replaceState(null,'','#project')}
$('#enterFloor').addEventListener('click',e=>openRoom(+floorSelect.value,e.currentTarget));interior.querySelector('[data-close]').addEventListener('click',closeRoom);interior.addEventListener('cancel',e=>{e.preventDefault();closeRoom()});interior.addEventListener('close',()=>{if(returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true})});
function syncRoute(){const match=location.hash.match(/^#level-(0?[1-9]|1[0-5])$/);if(match){if(!interior.open){project.scrollIntoView({behavior:'instant'});lockDay(640);openRoom(+match[1],$('#enterFloor'),false)}else if(chosenFloor!==+match[1]){openRoom(+match[1],returnFocus||$('#enterFloor'),false)}modalHash=!!history.state?.astraFloor}else if(interior.open){modalHash=false;interior.close()}}
window.addEventListener('popstate',syncRoute);window.addEventListener('hashchange',syncRoute);
$('#briefBtn').addEventListener('click',()=>{closeMenu();brief.showModal();$('#briefForm input').focus()});brief.querySelector('[data-close]').addEventListener('click',()=>brief.close());
[interior,brief].forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){if(d===interior)closeRoom();else d.close()}}));
$('#briefForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),title=String(f.get('title')||'').trim(),field=e.currentTarget.elements.title;if(!title){field.setCustomValidity('Give your project a name.');field.reportValidity();return}const body='VIGA / ASTRA — PROJECT BRIEF\n\nProject: '+title+'\nScope: '+f.get('scope')+'\nSite notes: '+String(f.get('notes')||'').trim()+'\n\nLocal worksheet. No enquiry has been sent.\n';const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='astra-project-brief.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);$('#briefStatus').textContent='Your download is ready. Nothing was sent.'});
$('#briefForm input').addEventListener('input',e=>e.target.setCustomValidity(''));
let heights=[],navHeight=0,ww=0,truckWidth=0,cardWidth=0,request=0,lastY=0,lastZone='',stageH=0;
function measure(){navHeight=document.querySelector('header').offsetHeight;stageH=$('.hero-stage').offsetHeight;ww=document.documentElement.clientWidth;truckWidth=truck.offsetWidth;cardWidth=rail.firstElementChild.offsetWidth;heights=[hero,services,project,fit].map(e=>({top:e.getBoundingClientRect().top+scrollY,end:Math.max(1,e.offsetHeight-e.querySelector('.stage').offsetHeight)}));schedule()}
function sectionP(k,y){return cap((y+navHeight-heights[k].top)/heights[k].end)}
serviceButtons.forEach((b,i)=>b.addEventListener('click',()=>{if(reduced())return;scrollTo({top:heights[1].top-navHeight+heights[1].end*.72*(i/3),behavior:'instant'})}));
function update(){request=0;if(!heights.length)return;const y=scrollY,[hp,sp,tp,fp]=[0,1,2,3].map(k=>sectionP(k,y));const low=reduced();if(!low){
 const dip=smooth(cap(hp/.25)),lift=smooth(cap((hp-.25)/.72));const sway=Math.sin(lift*Math.PI*2.1)*4.1*lift;
 $('#hoist').style.transform='translate('+(-13*lift)+'px,'+(-166*lift)+'px) rotate('+sway+'deg)';
 $('#rope').style.transform='translateY('+(-75*(1-dip))+'px)';$('#hook').style.transform='translateY('+(-75*(1-dip))+'px)';
 const onRoad=cap(sp/.72),turn=smooth(cap((sp-.71)/.14)),open=smooth(cap((sp-.83)/.095)),zoom=smooth(cap((sp-.915)/.085));
 const travel=ww*.59*onRoad, start=ww*.04;const x=start+travel*.67;const k=Math.min(1,ww*.88/truckWidth);
 truck.style.transform='perspective(780px) translateX('+x+'px) rotateY('+(-66*turn)+'deg) scale('+((1-.23*turn)*k)+')';truck.style.opacity=String(1-smooth(cap((turn-.22)/.78)));const rotation=(travel/(26*truckWidth/820))*180/Math.PI;
 document.querySelectorAll('.wheel').forEach(w=>w.setAttribute('transform','rotate('+rotation.toFixed(2)+')'));$('.road').style.setProperty('--asphalt',(-travel*.75)+'px');$('.skyline').style.transform='translateX('+(-travel*.16)+'px)';
 rail.style.transform='translateX('+(-cardWidth*3*onRoad)+'px)';const si=Math.round(onRoad*3);if(si!==prevService){prevService=si;$('#serviceCounter').textContent=String(si+1).padStart(2,'0')+' — 04';serviceButtons.forEach((b,i)=>b.setAttribute('aria-current',String(si===i)))}
 const alpha=smooth(cap((sp-.745)/.09));portal.style.opacity=String(alpha);portal.style.setProperty('--portal-bg',String(.97*alpha));portal.style.setProperty('--open',(open*110)+'deg');portal.style.setProperty('--zoom',String(.45+alpha*.62+zoom*13));portal.style.backgroundColor=zoom>.9?'rgba(5,8,9,.99)':'';
 }else{$('#hoist').style.transform='none';$('#rope').style.transform='none';$('#hook').style.transform='none';truck.style.transform='none';truck.style.opacity='1';rail.style.transform='none';portal.style.opacity='0'}
 if(!interior.open){if(timelineLock!==null&&Math.abs(y-timelineLock)>18)timelineLock=null;if(timelineLock===null)setDay(low?640:mix(1,640,tp))}
 if(roomLock!==null&&Math.abs(y-roomLock)>18)roomLock=null;if(roomLock===null){const v=low?0:fp*3;if(v!==prevFit){drawRoom(rooms,fitButtons,v);prevFit=v}}
 const active=y+navHeight+stageH*.27,zone=active>=document.querySelector('#fleet').offsetTop?'fleet':active>=heights[2].top?'project':active>=heights[1].top?'services':'';if(zone!==lastZone){lastZone=zone;$$('header nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+zone))}
 window.renderHaul?.(sp,low,y+navHeight+stageH>=heights[1].top-10 && y+navHeight<=heights[2].top+10);lastY=y;
}
function schedule(){if(!request)request=requestAnimationFrame(update)}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});if('ResizeObserver'in window){const ro=new ResizeObserver(measure);ro.observe(document.documentElement);ro.observe(rail.firstElementChild)}motion.addEventListener?.('change',()=>{timelineLock=roomLock=null;prevFit=-1;measure()});document.fonts?.ready.then(measure);measure();setDay(1);interiorPhase(0);syncRoute();

