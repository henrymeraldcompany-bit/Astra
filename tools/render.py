# Original parametric assets for ASTRA, rendered with Blender 4.x / Cycles.
# blender -b -t 7 -P tools/render.py -- /path/to/assets
import bpy, math, random, sys, os
from mathutils import Vector
from math import sin,cos,pi
out=sys.argv[sys.argv.index('--')+1]; os.makedirs(out,exist_ok=True)
s=bpy.context.scene
s.render.engine='CYCLES'; s.cycles.samples=48;s.cycles.use_denoising=False;s.cycles.max_bounces=5
s.render.resolution_percentage=100;s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=85
s.render.threads_mode='FIXED';s.render.threads=7
mats={}
def mat(name,rgb,metal=0,rough=.6,grain=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
 n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if grain:
  no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=grain;no.inputs['Detail'].default_value=3;tex=n.new('ShaderNodeTexCoord');m.node_tree.links.new(tex.outputs['Object'],no.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*[v*.55 for v in rgb],1);ramp.color_ramp.elements[1].color=(*[min(1,v*1.4+.01) for v in rgb],1);m.node_tree.links.new(no.outputs['Fac'],ramp.inputs[0]);m.node_tree.links.new(ramp.outputs[0],p.inputs['Base Color']);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.11;b.inputs['Distance'].default_value=.045;m.node_tree.links.new(no.outputs['Fac'],b.inputs['Height']);m.node_tree.links.new(b.outputs['Normal'],p.inputs['Normal'])
 mats[name]=m;return m
con=mat('Formed concrete',(.49,.47,.42),0,.87,4); lightcon=mat('Pale limestone',(.72,.69,.61),0,.7,7); dirt=mat('Excavated earth',(.26,.15,.077),0,.97,7); road=mat('Asphalt',(.095,.105,.105),0,.95,18);steel=mat('Graphite steel',(.12,.15,.17),.58,.32,3);dark=mat('Black graphite',(.023,.028,.03),.24,.39);rust=mat('Oxidised rebar',(.26,.11,.045),.42,.65);orange=mat('Enamel orange',(1,.142,.009),.34,.28,5);bright=mat('Reflective strip',(1,.49,.045),.2,.3); silver=mat('Machined alloy',(.55,.63,.65),.82,.23); glass=mat('Smoky glazing',(.088,.20,.23),.66,.16); glight=mat('Pale glazing',(.20,.34,.35),.59,.19);wood=mat('Oak joinery',(.39,.19,.08),0,.5,2); green=mat('Foliage',(.16,.22,.08),0,.8,10); cloth=mat('Upholstery',(.52,.47,.35),0,.96,18); white=mat('Ivory',(.86,.85,.78),0,.69); tire=mat('Rubber',(.022,.025,.024),.03,.88,12);sky=mat('Distant masonry',(.45,.49,.49),0,.89)
vs={};fs={}
def poly(points,faces,m):
 key=m.name
 if key not in vs:vs[key]=[];fs[key]=[]
 o=len(vs[key]);vs[key]+=list(points);fs[key]+=[tuple(o+i for i in f) for f in faces]
def cube(x,y,z,a,b,c,m,angle=0):
 pts=[]
 for u,v,w in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  u*=a/2;v*=b/2;pts.append((x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z+w*c/2))
 poly(pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def cyl(p,q,r,m,sides=12,r2=None):
 p=Vector(p);q=Vector(q);v=(q-p).normalized();a=v.cross(Vector((0,0,1)) if abs(v.z)<.95 else Vector((0,1,0))).normalized();b=v.cross(a);pts=[]
 for e,radius in ((p,r),(q,r if r2 is None else r2)):
  for k in range(sides):
   th=2*pi*k/sides;pts.append(e+radius*(cos(th)*a+sin(th)*b))
 poly(pts,[tuple(range(sides-1,-1,-1)),tuple(range(sides,2*sides))]+[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)],m)
def line(p,q,r,m):cyl(p,q,r,m,6)
def ell(x,y,z,rx,ry,rz,m,n=9):
 pts=[(x+rx*sin(pi*j/6)*cos(2*pi*i/n),y+ry*sin(pi*j/6)*sin(2*pi*i/n),z+rz*cos(pi*j/6)) for j in range(7) for i in range(n)]
 poly(pts,[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(6) for i in range(n)],m)
def start():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete();vs.clear();fs.clear();random.seed(39)
 s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.73,.85,1,1);bg.inputs['Strength'].default_value=.58
def light(loc,aim,power,size,color):
 d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new('Softbox',d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(vec,energy):
 d=bpy.data.lights.new('Sun','SUN');d.energy=energy;d.angle=math.radians(6);d.color=(1,.85,.68);o=bpy.data.objects.new('Sun',d);s.collection.objects.link(o);o.rotation_euler=Vector(vec).to_track_quat('-Z','Y').to_euler()
def render(name,loc,aim,lens,w,h,ortho=0):
 for key in vs:
  m=bpy.data.meshes.new(key);m.from_pydata(vs[key],[],fs[key]);m.materials.append(mats[key]);o=bpy.data.objects.new(key,m);s.collection.objects.link(o)
 cd=bpy.data.cameras.new('Plate camera');c=bpy.data.objects.new('Plate camera',cd);s.collection.objects.link(c);s.camera=c;c.location=loc;c.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler();cd.lens=lens;cd.clip_end=2000
 if ortho:cd.type='ORTHO';cd.ortho_scale=ortho
 s.render.resolution_x=w;s.render.resolution_y=h;s.render.filepath=os.path.join(out,name+'.webp');bpy.ops.render.render(write_still=True)
 print('COMPLETED',name,flush=True)
def tree(x,y,z,scale=1):
 cyl((x,y,z),(x,y,z+1.4*scale),.09*scale,wood);ell(x,y,z+1.8*scale,.65*scale,.66*scale,.89*scale,green)
def person(x,y,z,sc=1):
 for dx in [-.11,.11]:cyl((x+dx,y,z+.03),(x+dx*.7,y,z+.76*sc),.085,steel)
 cube(x,y,z+1.03*sc,.45,.25,.55*sc,orange);ell(x,y,z+1.47*sc,.15,.14,.19,wood);ell(x,y,z+1.61*sc,.18,.17,.11,bright)
def tower(stage):
 start();cube(0,0,-.29,380,320,.5,con);cube(0,-14,-.025,300,8,.09,road)
 for k in range(-16,17):cube(k*7,-14,.035,3,.12,.018,white)
 for i in range(42):
  x=random.uniform(-95,100);y=random.uniform(29,85);a=random.uniform(3,9);b=random.uniform(5,10);h=random.uniform(3.5,10.5);cube(x,y,h/2,a,b,h,sky)
  for j in range(2,int(h),2):
   for kk in range(max(2,int(a/1.75))):cube(x-a*.33+kk*1.42,y-b/2-.02,j,.76,.05,.74,glight if (kk+j)%3 else glass)
  cube(x,y,h+.12,a*1.03,b*1.02,.23,con);cube(x-.7,y+.6,h+.56,1.4,1.05,.88,sky)
 for i in range(-10,12):
  tx=i*3.6;ty=15+random.random()*1.6;tree(tx,ty,.1,1.05+random.random()*.75)
  for j in range(6):ell(tx+random.uniform(-.6,.6),ty+random.uniform(-.43,.43),2.5+random.uniform(-.4,.5),.68,.55,.55,green)
 for k in range(-9,11):
  xx=k*4.2;cube(xx,-9.5,.12,4.12,1.65,.2,lightcon)
 for k in [-15,16]:
  cyl((k,-10.1,.15),(k,-10.1,3.8),.07,steel);line((k,-10.1,3.8),(k,-11.4,3.95),.05,steel);cube(k,-11.55,3.91,.36,.74,.16,dark)
 if stage<5:
  for k in range(7):cube(-7.3+k*2.47,-7.6,.48,2.22,.15,.75,con);cube(-7.3+k*2.47,-7.69,.60,.9,.05,.11,orange)
 # A terraced fifteen-storey model, held in the exact same position in every plate.
 cube(0,0,.04,16,12,.18,dirt);n=[0,3,7,11,15,15][stage]
 for i in range(16):
  x=(i%4-1.5)*3.7;y=(i//4-1.5)*2.6;cube(x,y,.2,1.3,1.25,.35,con)
  if stage<5:
   for dx in [-.17,.17]:line((x+dx,y,.35),(x+dx,y,max(.9,n*1.88+.6)),.034,rust)
 for j in range(n):
  z=j*1.88;w=13.8 if j<11 else 12.15;d=9.7 if j<9 else 8.55
  cube(0,0,z+.27,w,d,.33,lightcon if stage==5 else con)
  for sx in [-.46,-.17,.17,.46]:
   for sy in [-.46,0,.46]:cube(sx*w,sy*d,z+1.14,.36,.42,1.78,con)
  cube(.9,.75,z+1.01,2.05,2.3,1.8,con)
  if stage==5 or (stage==4 and j<9) or (stage==3 and j<3):
   for k in range(10):
    x=(k-4.5)*w*.094
    for sd in [-1,1]:
     y=sd*d*.47;cube(x,y,z+1.17,w*.087,.14,1.43,[glass,glight,glass,glass][(k*7+j*3)%4]);cube(x+w*.045,y,z+1.17,.09,.20,1.5,steel)
   for k in range(7):
    y=(k-3)*d*.132;cube(w*.47,y,z+1.17,.14,d*.121,1.43,[glass,glight,glass][(k+j)%3])
  elif stage>0:
   for dx in [-w*.48,w*.48]:
    for dy in [-d*.48,d*.48]:line((dx,dy,z+.4),(dx,dy,z+1.15),.035,bright)
   for dy in [-d*.48,d*.48]:line((-w*.48,dy,z+1.05),(w*.48,dy,z+1.05),.035,bright)
 if n: cube(0,0,n*1.88+.17,12.35 if n>11 else 13.8,8.7 if n>9 else 9.7,.25,lightcon)
 if stage<5:
  # Freestanding tower crane, welded lattice, tie cables, operator cab and counterweight.
  cx,cy=-8.4,2;h=max(13,n*1.88+4)
  for xx in [-.38,.38]:
   for yy in [-.38,.38]:line((cx+xx,cy+yy,.1),(cx+xx,cy+yy,h),.093,bright)
  for j in range(int(h/1.25)):
   z=j*1.25
   for yy in [-.38,.38]:line((cx-.38,cy+yy,z),(cx+.38,cy+yy,z+1.25),.052,bright);line((cx+.38,cy+yy,z),(cx-.38,cy+yy,z+1.25),.052,bright)
  for yy in [-.42,.42]:
   line((cx-4,cy+yy,h),(cx+15,cy+yy,h),.13,bright);line((cx-4,cy+yy,h+.7),(cx+15,cy+yy,h+.7),.085,bright)
   for k in range(-4,15):line((cx+k,cy+yy,h),(cx+k+1,cy+yy,h+.7),.05,bright)
  line((cx,cy,h+3),(cx+13,cy,h+.65),.039,steel);line((cx,cy,h+3),(cx-3.5,cy,h+.65),.039,steel);line((cx,cy,h),(cx,cy,h+3),.11,bright);cube(cx-2.9,cy,h+.4,1.8,1.2,1.25,con);cube(cx+.8,cy-.2,h-.52,1.25,1,.94,glass)
  line((cx+9,cy,h),(cx+9,cy,h-4),.035,dark);cube(cx+9,cy,h-4.4,2.2,.28,.28,rust)
 else:
  cube(0,0,n*1.88+.92,5.1,3.5,1.6,steel)
  for k in range(4):tree(-5+k*3.2,-6.3,.16,.95)
 for k in range(4):person(-6+k*3.2,-8+(k%2)*.7,.01,.93)
 for k in range(3):
  x=-16+14*k;cube(x,-15.6,.44,2.7,1.25,.56,[orange,white,steel][k]);cube(x+.1,-15.6,.87,1.55,1.12,.42,glass)
  for dx in [-.83,.83]:
   for dy in [-.6,.6]:cyl((x+dx,-15.6+dy-.10,.29),(x+dx,-15.6+dy+.10,.29),.29,tire)
 sun((.6,.5,-1),3.0);render('tower-'+str(stage),(33,-60,28),(0,0,13.3),55,1000,820,49)
def room(stage):
 start();f=wood if stage==3 else con
 cube(0,1,-.17,12,15,.34,f);cube(0,1,3.74,12,15,.32,white if stage>1 else con);cube(-5.8,1,1.8,.4,15,3.7,lightcon);cube(0,8.3,1.8,12,.3,3.75,white if stage>1 else con)
 for y in [-4.2,-.6,3,6.6]:cube(5.55,y,1.85,.42,.4,3.7,con);cube(-5.45,y,1.85,.5,.54,3.7,con)
 for i in range(6):cube(0,-4.5+i*2.32,3.47,11.5,.28,.36,wood if stage==3 else con)
 for k in range(22):
  x=11+random.random()*11;y=-9+random.random()*32;h=1+random.random()*8;cube(x,y,-1.8+h/2,1.8,2.4,h,sky)
 if stage>=1:
  for i in range(10):cube(5.63,-5+i*1.38,1.85,.10,.1,3.7,steel)
  cube(5.63,1,1.75,.10,14,.08,steel)
  for i in range(5):line((-4.85+i*.16,-6,3.12),(-4.85+i*.16,8,3.12),.05,silver)
 if stage in [0,1]:
  for k in range(9):cube(-3.2+k*.19,4,.14+(k%3)*.08,.15,3.2,.16,wood)
  for x in [-2,-.1]:
   for y in [2.6,4.1]:line((x,y,.1),(x,y,3.05),.035,orange)
  for z in [.3,1.5,2.7]:cube(-1.05,3.35,z,2.15,1.65,.10,wood)
  line((-2,2.6,.23),(-.1,2.6,2.75),.035,steel)
 if stage>=2:
  cube(-.3,8.03,1.84,5.1,.13,2.62,wood)
  for i in range(24):cube(-2.72+i*.21,7.93,1.84,.075,.13,2.62,lightcon)
  for j in range(8):cube(-5.45,-4+j*1.4,1.5,.17,.052,2.98,wood)
  for x in [-3,0,3]:
   for y in [-2,2,6]:cyl((x,y,3.47),(x,y,3.56),.13,white)
 if stage==3:
  for i in range(-23,24):cube(i*.25,1,.002,.007,14,.008,dirt)
  cube(-1.75,2.4,.23,3.9,1.23,.32,wood);cube(-1.75,2.97,.7,3.92,.27,.85,cloth)
  for x in [-3.05,-1.75,-.45]:cube(x,2.37,.47,1.23,.91,.29,cloth)
  for x in [-3.60,.10]:cube(x,2.43,.65,.29,1.2,.57,cloth)
  cube(-1.5,.8,.34,2.6,1.03,.12,lightcon);cube(-1.5,.8,.17,.88,.68,.35,wood);cube(-1.3,.81,.445,.47,.31,.085,wood);cyl((-2.22,.81,.41),(-2.22,.81,.75),.12,steel)
  for i in range(2):
   x=2.4;y=.5+i*1.9;cube(x,y,.4,.95,.91,.26,cloth,-.32);cube(x+.44,y,.75,.19,.93,.79,cloth,-.32)
   for dx in [-.33,.33]:
    for dy in [-.31,.31]:cyl((x+dx,y+dy,.03),(x+dx,y+dy,.38),.041,wood)
  for x,y in [(-4.5,6.8),(4.6,4.8)]:cyl((x,y,.01),(x,y,.64),.37,lightcon);tree(x,y,.6,.64)
  for k in range(3):line((1.3+k*.55,6.4,3.56),(1.3+k*.55,6.4,2.56+k*.13),.016,steel);ell(1.3+k*.55,6.4,2.46+k*.13,.25,.25,.16,bright)
 sun((-.63,.56,-.64),3.2);light((3,-2,3),(0,6,1),410,5,(1,.87,.72));render('interior-'+str(stage),(1.25,-6.62,1.62),(-.5,4,1.5),23,1050,665)
def loader():
 start();cube(0,0,-.10,150,150,.18,dark)
 # Four thick treaded wheels, inset hubs, bolts and axle caps.
 for x in [-1.78,1.58]:
  for sgn in [-1,1]:
   y=sgn*1.17
   cyl((x,y-sgn*.32,.86),(x,y+sgn*.35,.86),.88,tire,48)
   cyl((x,y+sgn*.354,.86),(x,y+sgn*.39,.86),.51,orange,40);cyl((x,y+sgn*.396,.86),(x,y+sgn*.46,.86),.27,steel,32)
   for k in range(10):
    a=k*pi/5;cyl((x+.365*cos(a),y+sgn*.393,.86+.365*sin(a)),(x+.365*cos(a),y+sgn*.43,.86+.365*sin(a)),.047,silver,6)
   for k in range(26):
    a=2*pi*k/26;v=Vector((cos(a),0,sin(a)));t=Vector((-sin(a),0,cos(a)));p=Vector((x,y,.86))+v*.865
    pts=[p+t*(i*.112+(j*.055))+Vector((0,j*.34,0))+v*(l*.05) for l in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    poly(pts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],tire)
 cube(-.2,0,1.26,5.1,1.85,.62,steel);cube(-1.73,0,1.94,2.45,2,.86,orange)
 for x in [-1.76,1.55]:
  for y in [-1.13,1.13]:cube(x,y,1.83,2.12,.69,.17,orange)
 for k in range(12):cube(-2.69+k*.117,-1.012,1.94,.057,.053,.50,dark)
 cube(-.03,0,1.92,1.53,1.7,.49,orange);cube(-.14,0,2.81,1.47,1.52,1.47,glass)
 for x in [-.88,.58]:
  for y in [-.77,.77]:cube(x,y,2.82,.09,.09,1.55,dark)
 cube(-.14,0,3.64,1.73,1.82,.15,orange);cube(-.14,-.78,2.31,1.43,.084,.095,dark);cube(-.14,-.78,3.11,.068,.082,1.03,dark)
 cyl((-1.25,.45,2.33),(-1.25,.45,3.15),.095,steel);cyl((-1.25,.45,3.15),(-1.25,.45,3.28),.13,dark)
 for j in range(3):cube(-.73,-1.13-j*.07,1.37-j*.22,.6,.28,.08,silver)
 for sy in [-.6,.60]:
  cyl((.34,sy,1.48),(2.12,sy,2.48),.20,orange,8);cyl((2.12,sy,2.48),(3.46,sy,.91),.22,orange,8);cyl((.89,sy+.08,1.41),(2.17,sy+.08,2.22),.13,steel);cyl((2.13,sy+.08,2.19),(2.57,sy+.08,2.44),.071,silver);cyl((1.43,sy,1.74),(3.28,sy,.94),.15,orange,8)
  for x,z in [(.4,1.5),(2.12,2.48),(3.45,.91)]:cyl((x,sy-.24,z),(x,sy+.24,z),.16,steel,20)
 profile=[(3.02,1.52),(3.30,1.54),(3.55,.66),(4.52,.25),(4.65,.22),(4.48,.06),(3.36,.31),(3.04,.62)]
 poly([(x,y,z) for y in [-1.41,1.41] for x,z in profile],[(0,1,2,3,4,5,6,7),tuple(range(15,7,-1))]+[(j,(j+1)%8,(j+1)%8+8,j+8) for j in range(8)],steel)
 for y in [-1.41,1.41]:poly([(3.03,y,1.52),(3.31,y,1.47),(4.50,y,.18),(3.29,y,.32)],[(0,1,2,3)],orange)
 for y in [-1.15,-.75,-.35,.05,.45,.85,1.15]:cube(4.56,y,.13,.38,.11,.13,silver)
 sun((.5,.6,-.8),3.7);light((2,-7,8),(0,0,1.7),2200,6,(.71,.84,1));render('fleet', (9,-13,6.6),(.6,0,1.55),50,1120,695)
for i in range(6):tower(i)
for i in range(4):room(i)
loader()

