// Used by browser.py. Run against a fresh same-origin copy of the page.
async function runAcceptance(win) {
  const doc=win.document, checks=[];
  const $=s=>doc.querySelector(s);
  const click=s=>$(s).click();
  const at=async t=>{
    win.scrollTo(0,Math.round(t*win.innerHeight));
    await frame();
  };
  const frame=()=>new Promise(res=>win.requestAnimationFrame(()=>win.requestAnimationFrame(res)));
  const wait=async fn=>{
    const end=Date.now()+5000;
    while(!fn()&&Date.now()<end)await frame();
    return fn();
  };
  function ok(label,condition){
    if(!condition)throw Error(label);
    checks.push(label);
  }
  async function drawn(id,name){
    const canvas=$(id);
    ok(name,await wait(()=>canvas.dataset.drawn&&canvas.dataset.drawn===canvas.dataset.request));
  }
  await doc.fonts.ready;
  await frame();
  ok('Title',doc.title.includes('VIGA'));
  ok('Viewport',doc.documentElement.scrollWidth<=win.innerWidth);
  ok('Crane height',$('.mast img').getBoundingClientRect().height>win.innerHeight*.9);
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(win.innerWidth<=740){
    click('.menu');
    ok('Menu opened',!$('#mobileNav').hidden);
    click('#mobileNav a[href="#services"]');
    ok('Menu closed',$('#mobileNav').hidden);
  }
  if(reduced){
    ok('Static rail',win.getComputedStyle($('.rail')).display==='grid');
    ok('Opening static position',$('#hoist').getBoundingClientRect().top+win.scrollY<win.innerHeight);
  }else{
    await at(0);const a=$('#hoist').style.transform;
    await at(.75);ok('Lift',a!==$('#hoist').style.transform);
    await at(1.94);const w=$('.wheel').style.transform;
    click('#serviceSteps button:nth-of-type(3)');await frame();
    ok('Service rail',$('#serviceCounter').textContent==='03 — 04');
    ok('Wheel rotation',w!==$('.wheel').style.transform);
    await at(6.98);
    ok('Articulated doors',$('#truck .door.l').style.transform==='rotateY(-110deg)'&&$('#truck .door.r').style.transform==='rotateY(110deg)');
    await at(7.84);ok('Through threshold',$('.portal').style.display==='flex');
    await at(8.6);ok('Tower exposed',$('.portal').style.display==='none');
  }
  click('header a[href="#services"]');await frame();
  click('.trades button:nth-child(2)');await frame();
  ok('Concrete details',$('#tradeDialog').open&&$('#tradeTitle').textContent==='Concrete');
  click('#tradeDialog [data-brief]');
  ok('Quote scope',$('#briefDialog').open&&$('#briefForm select').value==='Concrete');
  click('#briefDialog [data-close]');
  click('header a[href="#project"]');await frame();
  for(const [n,day] of ['001','112','244','376','508','640'].entries()){
    const b=doc.querySelectorAll('#ticks button')[n];
    b.click();
    ok('Day '+day,$('#day').value===day&&$('#phaseName').textContent===b.textContent);
    if(n!==5)await drawn('#build','Building frame '+day);
  }
  ok('All floors',doc.querySelectorAll('#floors g').length===15);
  const svg=$('#floors');
  for(let n=1;n<=15;n++){
    const g=$('#floors g[data-level="'+n+'"]');
    const p=svg.createSVGPoint(),b=g.getBBox();
    p.x=b.x+b.width/2;p.y=b.y+b.height/2;
    const xy=p.matrixTransform(g.getScreenCTM());
    const el=doc.elementFromPoint(xy.x,xy.y);
    ok('Pointer hit on level '+n+' at '+Math.round(xy.x)+','+Math.round(xy.y)+' got '+el?.tagName+' '+el?.className,el?.closest('[data-level]')===g);
  }
  $('#floor').value='7';click('#enterFloor');
  ok('Opened floor 7',$('#interiorDialog').open&&win.location.hash==='#level-07');
  for(const [i,b] of doc.querySelectorAll('#roomTabs button').entries()){
    b.click();await drawn('#roomStill','Interior stage '+i);
    ok('Stage label '+i,$('#roomPhaseText').textContent==='STAGE 0'+(i+1)+' / '+b.textContent.toUpperCase());
  }
  win.history.back();
  ok('Back closes room',await wait(()=>!$('#interiorDialog').open));
  await frame();
  click('#ticks button:last-child');
  const top=$('#floors g[data-level="15"]');
  top.focus();
  top.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  ok('Keyboard level 15',$('#roomTitle').textContent==='Level 15'&&$('#interiorDialog').open);
  click('#interiorDialog [data-close]');
  ok('Close returns to page',await wait(()=>!$('#interiorDialog').open));
  if(!reduced){
    await at(13);await drawn('#flight','Fly through');
    await at(14.3);
  }else $('#fitout').scrollIntoView();
  for(const b of doc.querySelectorAll('#fitTabs button')){
    b.click();await drawn('#room','Scroll room '+b.textContent);
    ok('Fitout '+b.textContent,b.getAttribute('aria-pressed')==='true');
  }
  click('header a[href="#fleet"]');await frame();
  ok('Loader',await wait(()=>$('.machine>img').naturalWidth>1000));
  click('#hotspots button:nth-child(3)');ok('Fleet hotspot',$('#legend button:nth-child(3)').getAttribute('aria-pressed')==='true');
  click('header a[href="#contact"]');await frame();click('#briefBtn');
  ok('Project brief',$('#briefDialog').open&&$('#briefForm').checkValidity()===false);
  click('#briefDialog [data-close]');
  win.location.hash='#level-07';
  ok('Direct route',await wait(()=>$('#interiorDialog').open&&$('#roomTitle').textContent==='Level 07'));
  click('#roomTabs button:last-child');
  win.location.hash='#level-12';
  ok('Room change',await wait(()=>$('#roomTitle').textContent==='Level 12'&&$('#roomPhaseText').textContent.includes('RAW SHELL')));
  win.history.back();
  ok('Room history',await wait(()=>$('#roomTitle').textContent==='Level 07'));
  win.history.forward();
  ok('Forward',await wait(()=>$('#roomTitle').textContent==='Level 12'));
  click('#interiorDialog [data-close]');
  ok('Close direct floor',win.location.hash==='#project'&&!$('#interiorDialog').open);
  return checks.length;
}
