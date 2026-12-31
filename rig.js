/* An original, dependency-free software 3D renderer for a single articulated freight rig.
 * World units are metres: X points toward the cab, Y across the chassis, Z upward.
 * The camera physically arcs around the same model and crosses the rear sill.
 */
(()=>{'use strict';
const stage=document.querySelector('.services-stage'),road=document.querySelector('.road-stage'),canvas=document.createElement('canvas');canvas.id='haulCanvas';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;top:0;left:0;width:100%;pointer-events:none;z-index:5';stage.append(canvas);
const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
const M=Math,pi=M.PI,cl=v=>M.max(0,M.min(1,v)),ss=t=>t*t*(3-2*t),ease=t=>ss(cl(t)),lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(v,n)=>v.map(x=>x*n),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>mul(v,1/(M.hypot(...v)||1));
let base=[],list=base,ctxText=[],treads=[],boltList=[],cargoX=-1.68,cargoHalf=4.83,rear=cargoX-cargoHalf;
const rgb=(c,k)=>'rgb('+[c>>16,(c>>8)&255,c&255].map(v=>M.round(M.min(255,v*k))).join(',')+')';
const shade=(p,c,inside=false)=>{const n=norm(cross(sub(p[1],p[0]),sub(p[2],p[0]))),a=.69+.38*M.max(0,dot(n,[-.38,-.54,.76]))+.06*M.abs(n[2]);return rgb(c,inside?1:a)};
function face(p,c,inside=false){list.push({p,color:shade(p,c,inside)})}
function box(x,y,z,w,d,h,c){
 const a=w/2,b=d/2,e=h/2,P=[[-a,-b,-e],[a,-b,-e],[a,b,-e],[-a,b,-e],[-a,-b,e],[a,-b,e],[a,b,e],[-a,b,e]].map(v=>add(v,[x,y,z]));
 for(const f of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])face(f.map(i=>P[i]),c)
}
function line(a,b,r,c,n=6){const v=norm(sub(b,a)),u=norm(cross(v,M.abs(v[2])>.9?[0,1,0]:[0,0,1])),z=cross(v,u),A=[],B=[];for(let i=0;i<n;i++){const ang=i*pi*2/n,off=add(mul(u,r*M.cos(ang)),mul(z,r*M.sin(ang)));A.push(add(a,off));B.push(add(b,off))}for(let i=0;i<n;i++){let j=(i+1)%n;face([A[i],A[j],B[j],B[i]],c)}face(A.slice().reverse(),c);face(B,c)}
function profile(points,y,depth,c){const a=points.map(([x,z])=>[x,y-depth/2,z]),b=points.map(([x,z])=>[x,y+depth/2,z]);face(a,c);face(b.slice().reverse(),c);for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face([a[i],b[i],b[j],a[j]],c)}}
const graphite=0x353d3f,black=0x202526,alloy=0xbabaab,oxy=0xe25a1d,hi=0xfc792e;
box(-.15,0,.80,12.8,1.1,.32,graphite);box(-2.3,0,1.06,9,2.28,.19,0x535c59);box(-6.45,0,.73,.13,2.42,.32,graphite);
for(const sy of [-1,1]){
 box(cargoX,sy*1.15,2.44,9.66,.083,2.52,oxy);
 // Corrugations, separate top/bottom rails, cast corner blocks, printed orange side stripe.
 for(let i=0;i<50;i++)box(rear+.15+i*.192,sy*1.197,2.43,.066,.073,2.36,0xe96127);
 box(cargoX,sy*1.22,1.18,9.74,.13,.13,0xb94b1c);box(cargoX,sy*1.22,3.71,9.74,.13,.12,hi);
 for(let ex of [rear+.01,cargoX+cargoHalf-.01]){box(ex,sy*1.18,2.44,.115,.16,2.58,0xcd501b);for(let z of [1.19,3.70])box(ex,sy*1.19,z,.18,.19,.16,0x943e1c)}
 for(let i=0;i<20;i++)box(-6.23+i*.46,sy*1.19,1.033,.18,.03,.073,i%2?0xd8bf86:0xaa4729)
 for(let x of [-.36,.03])box(x,sy*.88,.69,.058,.07,.63,graphite)
}
box(cargoX,0,3.71,9.66,2.34,.11,0xd47140);box(cargoX,0,1.20,9.66,2.34,.16,0x51493d);box(cargoX+cargoHalf,0,2.46,.10,2.34,2.50,oxy);
// Recessed inner lining, deep by design; it remains visible from the moving camera.
for(let i=0;i<19;i++){const x=rear+.22+i*.50;for(let y of [-1.09,1.09])box(x,y,2.42,.032,.04,2.30,0x44423a);box(x,0,3.61,.04,2.17,.04,0x484740)}
// Side decals are vector geometry rather than a flat baked image.
function letter(p,y,c){face(p.map(([x,z])=>[x,y,z]),c,true)}
const font={V:[[0,1],[.23,1],[.5,.25],[.77,1],[1,1],[.62,0],[.38,0]],I:[[0,0],[.24,0],[.24,1],[0,1]],G:[[1,.94],[1,.68],[.72,.78],[.37,.78],[.23,.61],[.23,.36],[.37,.22],[.73,.22],[.73,.4],[.53,.4],[.53,.59],[1,.59],[1,.08],[.70,0],[.29,0],[0,.25],[0,.71],[.29,1],[.72,1]],A:[[0,0],[.37,1],[.65,1],[1,0],[.74,0],[.68,.19],[.31,.19],[.25,0]]};
for(let sy of [-1,1]){let tx=-5.75;for(const ch of 'VIGA'){const w=ch==='I'?.32:1;letter(font[ch].map(([x,z])=>[tx+x*.6,1.93+z*.84]),sy*1.242,0x392b22);if(ch==='A')letter([[tx+.245,2.24],[tx+.306,2.47],[tx+.37,2.24]],sy*1.244,oxy);tx+=(w+.09)*.6}}
const cabPts=[[2.98,1.02],[5.16,1.02],[5.50,1.30],[5.45,1.99],[5.22,2.14],[4.88,3.17],[4.34,3.63],[3.57,3.61],[3.03,3.28]];profile(cabPts,0,2.12,hi);
for(const sy of [-1,1]){
 const Y=sy*1.073;letter([[3.80,2.14],[4.99,2.14],[4.75,3.00],[3.83,3.05]],Y,0x293b41);letter([[3.88,2.22],[4.90,2.22],[4.68,2.91],[3.88,2.95]],Y+sy*.007,0x758c8d);
 for(const [a,b] of [[[3.76,Y,1.54],[3.76,Y,3.08]],[[3.76,Y,1.51],[4.92,Y,1.51]]])line(a,b,.017,0xb84513)
 box(3.93,Y+sy*.012,2.04,.22,.035,.043,black);box(3.34,Y,2.62,.41,.04,.84,0xdc571b);
 line([4.88,Y,2.63],[5.04,Y+sy*.40,2.62],.035,graphite);box(5.05,Y+sy*.4,2.53,.12,.16,.39,graphite);
 box(5.45,sy*.78,1.82,.09,.46,.14,0xffe6ad);box(4.10,sy*.95,.91,.80,.32,.13,alloy);box(4.12,sy*.99,1.075,.71,.28,.14,alloy);
 box(2.06,sy*.94,.84,1.02,.4,.44,alloy);box(2.04,sy*1.155,.84,.08,.025,.43,graphite)
}
face([[5.23,-1.02,2.17],[5.23,1.02,2.17],[4.86,1.02,3.16],[4.86,-1.02,3.16]],0x6d878b);box(5.49,0,1.48,.12,1.56,.38,graphite);for(let z of [1.36,1.47,1.58])box(5.566,0,z,.02,1.49,.021,alloy);box(5.51,0,1.10,.19,2.14,.19,alloy);
line([3.13,.85,1.45],[3.13,.85,3.44],.068,alloy);box(3.12,.85,3.45,.17,.18,.10,graphite);
// Wheels are axisymmetric meshes; tread bars and bolt heads rotate with travel/radius.
for(let x of [-5.44,-4.44,1.19,2.20,4.71])for(let sy of [-1,1]){
 const y=sy*1.04,z=.54,r=.54;
 line([x,y-.19,z],[x,y+.19,z],r,0x262b2b,30);
 const Y=y+sy*.20;line([x,Y,z],[x,Y+sy*.038,z],.36,0xb8beb7,24);line([x,Y+sy*.038,z],[x,Y+sy*.085,z],.15,0x687575,20);
 treads.push({x,y,z,r,sy});boltList.push({x,y:Y+sy*.047,z,sy});
}
function door(side,angle){
 const x0=rear-.054,y0=side*1.18,dc=1.18;const vert=(off,z,depth=0)=>[x0-off*M.sin(angle)-depth*M.cos(angle),y0-side*off*M.cos(angle)+side*depth*M.sin(angle),z];
 face([vert(0,1.27),vert(dc,1.27),vert(dc,3.64),vert(0,3.64)],0xc95922);
 for(let k=0;k<6;k++){const q=k*.19+.035;face([vert(q,1.30,.025),vert(q+.05,1.30,.025),vert(q+.05,3.62,.025),vert(q,3.62,.025)],0xe57838)}
 for(let q of [.25,.88]){line(vert(q,1.28,.08),vert(q,3.58,.08),.029,alloy);line(vert(q,1.80,.09),vert(q+.16,1.76,.09),.025,graphite)}
 for(let z of [1.46,2.43,3.45])line(vert(0,z,.07),vert(.24,z,.07),.048,graphite)
}
const pathPolys=(polys,cam,fw,rt,up,W,H,F,cx,cy)=>{
 const batch=[];const near=.13;
 for(let i=0;i<polys.length;i++){const f=polys[i],campts=f.p.map(q=>{const d=sub(q,cam);return [dot(d,rt),dot(d,up),dot(d,fw)]});
  if(campts.every(q=>q[2]<near))continue;let points=campts;if(campts.some(q=>q[2]<near)){points=[];for(let j=0;j<campts.length;j++){const a=campts[j],b=campts[(j+1)%campts.length],A=a[2]>=near,B=b[2]>=near;if(A)points.push(a);if(A!==B){const u=(near-a[2])/(b[2]-a[2]);points.push([lerp(a[0],b[0],u),lerp(a[1],b[1],u),near])}}}
  const ret=points.map(a=>[cx+F*a[0]/a[2],cy-F*a[1]/a[2]]);if(ret.every(q=>q[0]<0)||ret.every(q=>q[0]>W)||ret.every(q=>q[1]<0)||ret.every(q=>q[1]>H))continue;
  batch.push({pts:ret,c:f.color,d:points.reduce((r,q)=>r+q[2],0)/points.length})
 }batch.sort((a,b)=>b.d-a.d);for(let i=0;i<batch.length;i++){const f=batch[i],p=f.pts;ctx.fillStyle=f.c;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)ctx.lineTo(p[j][0],p[j][1]);ctx.closePath();ctx.fill()}
};
let lastKey='';
window.renderHaul=function(p,reduced,vis){
 if(!vis)return;if(reduced)p=0;
 const W=stage.clientWidth,SH=stage.clientHeight,open=ease((p-.82)/.095),arc=ease((p-.69)/.15),zoom=ease((p-.91)/.09),expand=ease((p-.73)/.09),travel=cl(p/.72);
 const H=M.round(lerp(road.clientHeight,SH,expand)),key=[p.toFixed(5),W,H].join('/');if(key===lastKey)return;lastKey=key;
 const ratio=M.min(devicePixelRatio||1,1.6);if(canvas.width!==M.round(W*ratio)||canvas.height!==M.round(H*ratio)){canvas.width=M.round(W*ratio);canvas.height=M.round(H*ratio);canvas.style.height=H+'px'}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
 let F=M.min(W*1.36,H*3.5),theta=lerp(-.13,-pi/2,arc),dist=lerp(W<600?18:22,10.5,arc),aim=[lerp(-.4,-4.6,arc)+zoom*8,0,lerp(1.7,2.47,arc)],cam=[aim[0]+M.sin(theta)*dist,aim[1]-M.cos(theta)*dist,lerp(3.3,2.48,arc)];cam[0]+=zoom*6.8;
 const fw=norm(sub(aim,cam)),rt=norm(cross(fw,[0,0,1])),up=norm(cross(rt,fw)),cx=lerp(lerp(W*.39,W*.61,travel),W*.50,arc),cy=lerp(H*.56,H*.5,arc);
 if(expand>0){ctx.globalAlpha=expand;const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#aab5b8');bg.addColorStop(.48,'#cfccc0');bg.addColorStop(.49,'#90948c');bg.addColorStop(1,'#616863');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
 // Distant-to-near sorted surfaces from the same scene. All shadow, door and wheel motion is geometric.
 list=[];face([[-6.8,-1.30,.025],[5.54,-1.23,.025],[6.05,.77,.025],[5.54,2.45,.025],[-6.2,2.65,.025],[-7.1,1.21,.025]],0x686b60,true);
 for(let i=0;i<base.length;i++)list.push(base[i]);door(-1,open*110*pi/180);door(1,open*110*pi/180);
 const ang=(travel*18)/.54;
 for(const {x,y,z,r,sy} of treads){const Y=y+sy*.194;for(let i=0;i<19;i++){const a=i*pi*2/19-ang,b=a+.068;
 const pt=(v,rr,yy)=>[x+M.cos(v)*rr,yy,z+M.sin(v)*rr];face([pt(a,r*.96,Y),pt(b,r*.98,Y),pt(b+.09,r*.91,Y),pt(a+.09,r*.9,Y)],0x444943,true)}}
 for(const {x,y,z} of boltList)for(let i=0;i<8;i++){const a=i*pi/4-ang,X=x+.25*M.cos(a),Z=z+.25*M.sin(a);face([[X-.035,y,Z-.033],[X+.035,y,Z-.033],[X+.035,y,Z+.033],[X-.035,y,Z+.033]],0x4d5551,true)}
 pathPolys(list,cam,fw,rt,up,W,H,F,cx,cy);if(zoom>.06){ctx.fillStyle='rgba(8,13,15,'+(ease((zoom-.06)/.92)*.99)+')';ctx.fillRect(0,0,W,H)}
 stage.querySelector('.service-info').style.opacity=String(1-ease((p-.735)/.06));canvas.dataset.camera=arc.toFixed(3)+','+cam[0].toFixed(2);canvas.dataset.doors=String(M.round(open*110));canvas.dataset.travel=travel.toFixed(3);stage.classList.add('has-rig')
};
})();
