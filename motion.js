'use strict';

const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ratio=(t,a,b)=>cap((t-a)/(b-a));
function ease(t,a,b){const v=ratio(t,a,b);return v*v*(3-2*v)}
function pad(v){return String(v).padStart(2,'0')}
function makeButton(parent,text,fn){
  const button=document.createElement('button');
  button.textContent=text;
  button.addEventListener('click',fn);
  $(parent).append(button);
  return button;
}
function alpha(el,v){
  const on=v>.001;
  el.style.opacity=on?v.toFixed(3):'0';
  el.style.visibility=on?'visible':'hidden';
  el.inert=v<.45;
}
const media=matchMedia('(prefers-reduced-motion: reduce)');
const header=$('header'),stage=$('.stage'),rail=$('.rail'), intro=$('#intro');
const about=$('#about'),project=$('#project'),fit=$('#fitout'),passage=$('.passage');
const road=$('.road-stage'),fleet=$('#fleet'),machine=$('.machine');
const menu=$('.menu'),mobile=$('#mobileNav');
let h=0,w=0,unit=0,raf=0;
let projectLock=null,roomLock=null;

if(!media.matches&&!location.hash&&scrollY<2){
  intro.hidden=false;
  $$('.shutters i').forEach((node,i)=>node.style.setProperty('--delay',(i*62)+'ms'));
  const start=performance.now();
  const loading=now=>{
    if(intro.hidden)return;
    const progress=ratio(now-start,0,480);
    $('#percent').textContent=Math.round(progress*100)+'%';
    if(progress<1) requestAnimationFrame(loading);
    else{
      intro.classList.add('exit');
      setTimeout(()=>intro.hidden=true,1020);
    }
  };
  requestAnimationFrame(loading);
}
function closeMenu(){mobile.hidden=true;menu.setAttribute('aria-expanded','false')}
menu.addEventListener('click',()=>{
  mobile.hidden=!mobile.hidden;
  menu.setAttribute('aria-expanded',String(!mobile.hidden));
});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!mobile.hidden){closeMenu();menu.focus()}
});
addEventListener('pointerdown',e=>{
  if(!mobile.hidden&&!header.contains(e.target))closeMenu();
});

// Each WebP packs nine frames. Only the current and nearby sheets are kept
// decoded. Late image completions never overwrite a later scroll position.
const sheets=new Map();
function sheet(key){
  let image=sheets.get(key);
  if(!image){
    image=new Image();
    image.decoding='async';
    image.src='assets/reel/'+key+'.webp';
    image.addEventListener('error',()=>sheets.delete(key),{once:true});
  }
  sheets.delete(key);
  sheets.set(key,image);
  if(sheets.size>7)sheets.delete(sheets.keys().next().value);
  return image;
}
function paint(canvas,sequence,index,max){
  const no=Math.floor(index/9),tile=index%9;
  const key=sequence+no,stamp=key+'/'+tile;
  if(canvas.dataset.request===stamp)return;
  const img=sheet(key);
  canvas.dataset.request=stamp;
  const draw=()=>{
    if(canvas.dataset.request!==stamp)return;
    const x=canvas.width,y=canvas.height;
    canvas.getContext('2d',{alpha:false}).drawImage(img,(tile%3)*x,Math.floor(tile/3)*y,x,y,0,0,x,y);
    canvas.dataset.drawn=stamp;
  };
  if(img.complete&&img.naturalWidth) draw();
  else {img.addEventListener('load',draw,{once:true});img.addEventListener('error',()=>{delete canvas.dataset.request},{once:true})}
  if(no+1<max)sheet(sequence+(no+1));
  if(no>0)sheet(sequence+(no-1));
}
const serviceStops=[1.85,3.1,4.1,5.15];
const serviceButtons=serviceStops.map((p,i)=>{
  const btn=makeButton('#serviceSteps','',()=>seek(p));
  btn.setAttribute('aria-label','Go to capability '+(i+1));
  return btn;
});
for(let i=0;i<25;i++){
  const bar=document.createElement('i');
  bar.style.height=10+80*Math.sin(i/24*Math.PI)**1.45+'%';
  $('.histogram').append(bar);
}
let lastService=-1;
function drive(t){
  window.renderHaul(t,w,h);
  const pos=serviceStops.reduce((v,p,i)=>i?v+ratio(t,serviceStops[i-1],p):0,0);
  const narrow=w/h<.91;
  const offset=narrow?pos:pos<=1?pos*.75:.75+(pos-1)*.375;
  rail.style.transform='translate3d('+(-offset*about.offsetWidth)+'px,0,0)';
  const active=t>1.32&&t<5.62?Math.round(pos):-1;
  if(active!==lastService){
    lastService=active;
    $('#serviceCounter').textContent=pad(Math.max(0,active)+1)+' — 04';
    serviceButtons.forEach((btn,k)=>btn.setAttribute('aria-current',String(k===active)));
    $$('.rail article').forEach((el,i)=>el.inert=narrow?i!==active:active<0||Math.abs(i-active)>1);
  }
  $('.service-info').inert=active<0;
  $('.histogram').style.transform='scaleY('+(.35+.65*ease(t,3.08,4.08))+')';
}

const phases=['Groundworks','First lift','Core & shell','Topping out','Envelope','Handover'];
const phaseDays=[1,112,244,376,508,640];
const phaseButtons=phases.map((name,i)=>{
  const b=makeButton('#ticks',name,()=>setDay(phaseDays[i],true));
  b.setAttribute('aria-label','View '+name);
  return b;
});
const slider=$('#timeline'),floors=$('#floors'),floor=$('#floor'),hover=$('.floor-hover');
slider.addEventListener('input',()=>setDay(+slider.value,true));
let lastDay=0;
function setDay(day,lock=false){
  if(lock)projectLock=scrollY;
  if(lastDay===day)return;
  lastDay=day;
  const selected=phaseDays.findLastIndex(n=>n<=day);
  const ready=day===640;
  $('#day').value=String(day).padStart(3,'0');
  slider.value=day;
  slider.setAttribute('aria-valuetext','Day '+day+', '+phases[selected]);
  $('#phaseName').textContent=phases[selected];
  phaseButtons.forEach((b,i)=>b.setAttribute('aria-current',String(i===selected)));
  const frame=Math.round((day-1)/639*44);
  if(!ready)paint($('#build'),'build',frame,5);
  $('.handover').style.opacity=ease(day,570,635);
  if(ready!==floors.classList.contains('ready')){
    floors.classList.toggle('ready',ready);
    floors.setAttribute('aria-hidden',String(!ready));
    $$('#floors g').forEach(el=>el.setAttribute('tabindex',ready?'0':'-1'));
    hover.hidden=true;
  }
}
function polygonNode(type,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',type);
  Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));
  return node;
}
// Coordinates follow the actual elevation. The lower three floors belong
// to the glazed podium and the twelve above follow the balcony bands.
const bands=[25,54,83,111,140,169,197,225,253,281,309,337,367,411,454,500];
for(let n=1;n<=15;n++){
  floor.add(new Option('Level '+pad(n),n));
  const group=polygonNode('g',{'data-level':n,role:'button','aria-label':'Explore level '+n,tabindex:-1});
  const top=bands[15-n],bottom=bands[16-n],x=n<=3?306:331;
  group.append(polygonNode('polygon',{points:[x+','+top,(1000-x)+','+top,(1000-x)+','+bottom,x+','+bottom].join(' ')}));
  for(const event of ['mouseenter','focus'])group.addEventListener(event,()=>{hover.textContent='Level '+pad(n)+' ↗';hover.hidden=false});
  for(const event of ['mouseleave','blur'])group.addEventListener(event,()=>hover.hidden=true);
  group.addEventListener('click',()=>openRoom(n,group));
  group.addEventListener('keydown',e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();openRoom(n,group)}
  });
  floors.append(group);
}
floor.value='7';
$('#enterFloor').addEventListener('click',e=>openRoom(+floor.value,e.currentTarget));

const roomNames=['Raw shell','First fix','Finish work','Furnished'];
const roomFrames=[0,26,48,80];
const fitButtons=roomNames.map((name,i)=>makeButton('#fitTabs',name,()=>setRoom(roomFrames[i],true)));
const roomButtons=roomNames.map((name,i)=>makeButton('#roomTabs',name,()=>interiorPhase(i)));
function setRoom(index,lock=false){
  if(lock)roomLock=scrollY;
  paint($('#room'),'room',index,9);
  $('#roomDay').value=pad(Math.round(1+13*index/80));
  const selected=[0,20,34,61].findLastIndex(k=>k<=index);
  fitButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
}
function interiorPhase(i){
  paint($('#roomStill'),'room',roomFrames[i],9);
  $('#roomPhaseText').textContent='STAGE 0'+(i+1)+' / '+roomNames[i].toUpperCase();
  roomButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
}
const interior=$('#interiorDialog'),brief=$('#briefDialog'),tradeDialog=$('#tradeDialog');
let focusAfter=null;
function openRoom(n,origin,link=true){
  closeMenu();
  floor.value=String(n);
  focusAfter=origin;
  $('#roomTitle').textContent='Level '+pad(n);
  interiorPhase(0);
  if(!interior.open)interior.showModal();
  interior.querySelector('[data-close]').focus({preventScroll:true});
  if(link)history.pushState({astraFloor:n},'','#level-'+pad(n));
}
function closeRoom(){
  if(history.state?.astraFloor){history.back();return}
  interior.close();
  history.replaceState(null,'','#project');
}
interior.addEventListener('cancel',e=>{e.preventDefault();closeRoom()});
interior.addEventListener('close',()=>focusAfter?.focus({preventScroll:true}));
$$('dialog').forEach(dialog=>{
  const close=()=>dialog===interior?closeRoom():dialog.close();
  dialog.querySelector('[data-close]').onclick=close;
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)close();
  });
});
const trades=[
  ['Steel structures','We detail the connections, fabricate the frame, then plan the lifts and bolt each member into position. Survey checks keep the frame aligned as each bay goes up.'],
  ['Concrete','Crews set out each pour, tie the reinforcing steel and fix the formwork. After casting, the concrete cures before the forms come off and the next level begins.'],
  ['Civil works','From bulk excavation to the finished access road, the ground crew handles earthworks, buried drainage, retaining structures and paving.']
];
$$('[data-trade]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.trade;
  $('#tradeNumber').textContent=pad(i+1)+' / Services';
  $('#tradeTitle').textContent=trades[i][0];
  $('#tradeCopy').textContent=trades[i][1];
  tradeDialog.querySelector('[data-brief]').dataset.scope=i;
  tradeDialog.showModal();
});
$$('[data-brief]').forEach(b=>b.onclick=()=>{
  closeMenu();
  if(tradeDialog.open)tradeDialog.close();
  if(b.dataset.scope)$('#briefForm select').selectedIndex=+b.dataset.scope;
  brief.showModal();
  $('#briefForm input').focus();
});
$('#briefForm input').oninput=e=>e.target.setCustomValidity('');
$('#briefForm').onsubmit=e=>{
  e.preventDefault();
  const form=new FormData(e.currentTarget);
  if(!form.get('title').trim()){
    const title=e.currentTarget.elements.title;
    title.setCustomValidity('Give the project a name.');
    title.reportValidity();
    return;
  }
  const body=['VIGA / ASTRA — PROJECT BRIEF','','Project: '+form.get('title').trim(),'Scope: '+form.get('scope'),'Site notes: '+form.get('notes').trim(),'','Local worksheet. No enquiry has been sent.'].join('\n');
  const file=new Blob([body],{type:'text/plain;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);
  a.download='astra-project-brief.txt';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  $('#briefStatus').textContent='Your download is ready. Nothing was sent.';
};
const equipment=[
  ['Cargo module','Corrugated steel body with twin locking doors.',27,35],
  ['Twin rear axles','Paired axles spread the load across the trailer.',17,75],
  ['Tractor chassis','Low deck with a central coupling for the trailer.',49,78],
  ['Air-sprung cab','Raised driving position with wide-angle mirrors.',80,46]
];
function highlight(n){
  $$('#hotspots button,#legend button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.part===n)));
  $$('#legend span').forEach((s,i)=>s.hidden=i!==n);
}
equipment.forEach(([name,desc,x,y],i)=>{
  const dot=makeButton('#hotspots',pad(i+1),()=>highlight(i));
  dot.setAttribute('aria-label',name);
  dot.style.left=x+'%';dot.style.top=y+'%';
  const item=makeButton('#legend','',()=>highlight(i));
  item.innerHTML='<b>'+pad(i+1)+'</b><strong>'+name+'</strong><span>'+desc+'</span>';
  dot.dataset.part=item.dataset.part=i;
});
highlight(0);


// Position is measured in stable viewport heights. Ordinary wheel, touch,
// keyboard and browser history all drive the same reversible sequence.
function seek(t){
  intro.hidden=true;
  projectLock=roomLock=null;
  scrollTo({top:Math.round(t*unit),behavior:'instant'});
  draw();
}
const anchors={'#top':0,'#about':1.85,'#services':3.1,'#project':8.42,'#fitout':14.12,'#fleet':18.59};
function navigate(hash){
  const target=document.getElementById(hash.slice(1));
  if(!target)return;
  closeMenu();
  if(!media.matches&&Object.hasOwn(anchors,hash))seek(anchors[hash]);
  else target.scrollIntoView({behavior:'instant'});
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  if(location.hash!==a.hash)history.pushState(null,'',a.hash);
  navigate(a.hash);
}));
function syncRoute(){
  const match=location.hash.match(/^#level-(0?[1-9]|1[0-5])$/);
  if(match){
    if(!interior.open){
      if(media.matches)navigate('#project');else seek(11.38);
      setDay(640,true);
    }
    if(!interior.open||floor.value!==String(+match[1]))openRoom(+match[1],$('#enterFloor'),false);
  }else if(interior.open)interior.close();
  else if(location.hash)navigate(location.hash);
}
addEventListener('hashchange',syncRoute);
const heading=$('.machine h2'),siteBg=$('.site-bg'),loader=$('.machine>img');
const workUI=$('.work-ui'),track=$('.track'),tradesSection=$('#trades');
function showFleet(t){
  const wipe=ease(t,17.1,17.82),zoom=ease(t,17.75,18.55);
  machine.style.transform='translateX('+(-101*(1-wipe))+'%)';
  loader.style.transform='translate('+(-37*(1-zoom))+'%,'+(-13*(1-zoom))+'%) scale('+(2.62-1.62*zoom)+')';
  [heading,siteBg,$('.spec'),$('.machine .slash'),$('.machine dl')].forEach(el=>el.style.opacity=zoom);
}
function deckLight(light,glass){
  header.classList.toggle('light',light);
  header.classList.toggle('glass',glass);
}
function draw(){
  raf=0;
  const y=scrollY,t=y/unit;

  const dark=$('#record').getBoundingClientRect().top;
  const showcase=tradesSection.getBoundingClientRect();
  const contact=$('#contact').getBoundingClientRect().top;
  header.classList.toggle('end',contact<24);
  const rp=ratio(-showcase.top,0,h*2);
  if(media.matches){
    deckLight([$('.service-info'),project,fit,$('#record'),$('.steel')].some(el=>{const r=el.getBoundingClientRect();return r.top<32&&r.bottom>32}),true);
    return;
  }
  const leave=1-ease(t,11.52,12.09);
  if(t>.08)intro.hidden=true;
  alpha(road,t<7.63?1:0);
  if(t<7.63)drive(t);
  else if(t<8.5)window.renderHaul(t,w,h);
  else $('.portal').style.display='none';
  // The container eclipses the switch of scenes.
  alpha(project,t>=7.63&&t<=12.45?1:0);
  alpha(workUI,leave);
  if(t>=6.36&&t<12.45){
    if(projectLock!==null&&Math.abs(y-projectLock)>16)projectLock=null;
    if(projectLock===null)setDay(1+Math.round(639*ratio(t,8.45,11.04)));
    if(t>10.65)sheet('flight0');
  }
  const flightOpacity=ease(t,11.98,12.42)*(1-ease(t,13.72,14.02));
  alpha(passage,flightOpacity);
  if(flightOpacity>0){
    paint($('#flight'),'flight',Math.round(62*ratio(t,12.09,13.95)),7);
    if(t>13.36)sheet('room0');
  }
  const roomOpacity=ease(t,13.72,14.02);
  alpha(fit,roomOpacity);
  if(roomOpacity>0){
    if(roomLock!==null&&Math.abs(y-roomLock)>16)roomLock=null;
    if(roomLock===null)setRoom(Math.round(80*ratio(t,14.12,16.96)));
  }
  showFleet(t);
  track.style.transform='translateX('+(-50*ease(rp,.09,.90))+'%)';
  $('.track-progress').style.setProperty('--progress',Math.round(rp*100)+'%');
  const darkPart=(t>=7.18&&t<13.42)||(dark<32&&showcase.top>32)||(rp>.55&&contact>30);
  deckLight(darkPart||(t>=13.42&&t<17.56&&w/h<.91),t>=7.18&&contact>24);
}
function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
function measure(){
  w=document.documentElement.clientWidth;
  h=media.matches?innerHeight:stage.offsetHeight;unit=h;
  schedule();
}
function setup(){
  $$('.rail article').forEach(el=>el.inert=false);
  lastService=-2;
  if(media.matches){
    intro.hidden=true;
    for(const el of [road,project,fit,workUI]){
      el.style.cssText='';el.inert=false;
    }
    [$('.service-info'),rail,$('#hoist'),$('.mast'),$('.tagline'),$('.wordmark'),machine,loader,heading,siteBg,$('.machine .slash'),$('.spec'),$('.machine dl'),track].forEach(el=>el.style.cssText='');
    $('.service-info').inert=false;
    setDay(640);setRoom(0);
  }else projectLock=roomLock=null;
  measure();
  syncRoute();
}
addEventListener('resize',measure,{passive:true});
addEventListener('scroll',schedule,{passive:true});
media.addEventListener('change',setup);
document.fonts.ready.then(measure);
setup();
