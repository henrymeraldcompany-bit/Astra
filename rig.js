// An articulated box trailer. CSS keeps the real depth and the hinge pivots
// intact as the camera moves around the front, side and container opening.
(() => {
  'use strict';
  const rig = document.getElementById('rig');
  const clamp = n => Math.max(0, Math.min(1,n));
  const smooth = (a,b,n) => { const t=clamp((n-a)/(b-a)); return t*t*(3-2*t); };
  const mix = (a,b,t) => a+(b-a)*t;
  const hoops = [11,29,47,63,81,99].map(x => `
    <path d="M${x} 5v106" stroke="#020305" stroke-width="2.3"/>
    <path d="M${x-.45} 5v106" stroke="#616468" stroke-width=".48"/>
    <path d="M${x-1.5} 10h3m-3 25h3m-3 46h3m-3 23h3" stroke="#282a2b" stroke-width="3"/>`).join('');
  const face = `
    <rect width="110" height="116" fill="#0b0e11"/>
    <rect x="3" y="3" width="104" height="110" fill="#171b1e"/>
    <path stroke="#101316" stroke-width="5" d="M7 5V111M16 5V111M24 5V111M35 5V111M43 5V111M52 5V111M59 5V111M69 5V111M78 5V111M88 5V111M97 5V111M104 5V111"/>
    <path d="M29 19H81V38H63V79H81V98H29V79H47V38H29Z" fill="#ff621c"/>
    <path d="M30 21H80M30 80H80" stroke="#ff9358" opacity=".75"/>
    <path d="M55 0v116" stroke="#00000099" stroke-width="1.4"/>
    ${hoops}
    <path d="M4 15h7m-7 38h7m-7 48h7m88-86h7m-7 38h7m-7 48h7M39 72h9M62 72h9" stroke="#06090a" stroke-width="2.6"/>
    <g font-family="monospace" fill="#dadad8" font-weight="bold" text-anchor="end">
      <text x="103" y="12.5" font-size="3.6">VIGU 601850 4</text><text x="103" y="17" font-size="2.8">22G1</text>
    </g>`;
  const doors = [0,55].map(x=>`<div class="door ${x?'r':'l'}"><svg viewBox="${x} 0 55 116" preserveAspectRatio="none">${face}</svg></div>`).join('');
  document.querySelector('#hoist .cargo').innerHTML=doors;
  rig.innerHTML=`<div id="truck">
    <div class="broad">${[192,329,562,897].map(x=>`<div class="wheel" style="left:${x-55}px;--offset:${55-x}px"></div>`).join('')}</div>
    <div class="roof"></div><div class="hood"></div><div class="front"></div>
    <div class="rear"><div class="bay"></div><div class="tail"></div><div class="cargo">${doors}</div></div>
  </div>`;
  const truck=rig.firstElementChild;
  const [left,right]=rig.querySelectorAll('.door');
  const wheels=[...rig.querySelectorAll('.wheel')];
  const sky=document.querySelector('.skyline'), mast=document.querySelector('.mast');
  const hoist=document.querySelector('#hoist'), title=document.querySelector('.wordmark');
  const slope=document.querySelector('.asphalt'),deck=document.querySelector('.service-info');
  const ropes=document.querySelector('.sling'), cargo=hoist.querySelector('.cargo');
  const portal=document.querySelector('.portal');
  window.renderHaul=(t,w,h)=>{
    const centered=smooth(.16,1.12,t), release=smooth(1.18,1.93,t),rise=smooth(.5,1.74,t);
    const pivot=smooth(1.7,2.84,t),rear=smooth(5.24,6.31,t),turn=rear*90-(1-pivot)*90;
    const pull=smooth(6.23,6.97,t),enter=smooth(6.82,7.65,t);
    const travel=clamp((t-1.7)/3.6),fade=smooth(.06,.66,t);
    const liftHeight=1-.50*rise;
    const skinny=w/h<.91;
    const lock=title.offsetWidth;
    const wheelSize=Math.min(w*(skinny?.72:.25)/968,h*.19/360);
    const startX=lock*.127, endY=liftHeight*h-434*wheelSize;
    const y=mix(0,endY-h*(skinny?.52:.58)+lock*.13,centered);
    title.style.opacity=1-fade;
    title.style.transform='translateY('+(-h*.25*fade)+'px)';
    document.querySelector('.tagline').style.opacity=1-fade;
    hoist.style.transform='translate('+startX*centered+'px,'+(y-release*h*.52)+'px) scale('+mix(1,wheelSize*221/(lock*.248),centered)+')';
    cargo.style.opacity=1-smooth(.78,1.17,t);
    ropes.style.opacity=1-smooth(1.18,1.44,t);
    hoist.style.opacity=1-smooth(1.71,1.93,t);
    mast.style.transform='translate('+w*(centered*.14-travel*.56)+'px,'+(-rise*h*(skinny?.32:.4))+'px) scale('+mix(1,skinny?.96:.8,rise)+')';
    mast.style.opacity=1-smooth(2.48,3.07,t);
    sky.style.opacity=.47*rise*(1-rear);
    sky.style.backgroundPosition='center,'+(1+travel*9)+'% top';
    // The deck rises into the landing, then recedes in perspective below the turn.
    const bank=smooth(5.23,5.78,t),away=smooth(5.78,6.22,t);
    deck.style.transform='translateY('+((1-rise)*100+away*124+bank*33)+'%) rotate('+(-13*bank)+'deg) scaleX('+(1+.27*bank)+')';
    deck.style.opacity=1-away;
    slope.style.opacity=smooth(5.62,5.89,t)*(1-enter);
    slope.style.transform='translateY('+(h*.34*rear)+'px) rotate('+(-13*bank*(1-rear))+'deg)';
    const widthLimit=w*(skinny?.89:1)/(970*Math.cos(rear*Math.PI/2)+310*Math.sin(rear*Math.PI/2));
    const size=mix(Math.min(mix(wheelSize,h*.00172,rear),widthLimit),Math.max(w,h)/165,enter);
    const baseline=liftHeight*h-(189+20*(1-pivot))*size;
    const center=mix(baseline,h/2+size*50,rear);
    rig.style.display=t>.66&&t<7.7?'block':'none';
    rig.style.transform='translate('+Math.sin(rear*Math.PI)*w*(skinny?.01:.09)+'px,'+(center-h*.5+(1-smooth(.66,1.15,t))*h*.14)+'px) rotate('+(-12.8*Math.sin(rear*Math.PI))+'deg) scale('+size+')';
    rig.style.opacity=smooth(.78,1.11,t);
    truck.style.transform='rotateX('+3*Math.sin(rear*Math.PI)+'deg) rotateY('+turn+'deg)';
    left.style.transform='rotateY('+(-110*pull)+'deg)';
    right.style.transform='rotateY('+(110*pull)+'deg)';
    wheels.forEach(el=>el.style.transform='rotate('+travel*2060+'deg)');
    portal.style.display=t>=7.13&&t<8.44?'flex':'none';
    portal.style.opacity=smooth(7.13,7.61,t);
    const reveal=smooth(7.68,8.4,t);
    portal.firstElementChild.style.transform='rotateY('+(-92*reveal)+'deg)';
    portal.lastElementChild.style.transform='rotateY('+(92*reveal)+'deg)';
  };
})();
