import bpy, math, random, os, json
from mathutils import Vector
random.seed(4021)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'dist/assets/vegetation')
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,rough=.8):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;return m
bark=mat('Weathered bark',(0.22,.195,.139));bark2=mat('Trunk rings',(.30,.285,.21))
leaves=[mat('Leaf olive',(.17,.245,.066)),mat('Leaf emerald',(.082,.184,.071)),mat('Leaf sunlit',(.225,.335,.091)),mat('Leaf dark',(.044,.11,.038))]
class Mesh:
 def __init__(self,name,mats):self.name=name;self.v=[];self.f=[];self.mi=[];self.mats=mats
 def poly(self,points,inds,mi=0):
  off=len(self.v);self.v.extend([tuple(p) for p in points]);self.f.extend([tuple(off+i for i in t) for t in inds]);self.mi.extend([mi]*len(inds))
 def tube(self,points,radii,mi=0,sides=7):
  vs=[]
  for j,p in enumerate(points):
   tang=(points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized();u=tang.cross(Vector((0,0,1)))
   if u.length<.01:u=tang.cross(Vector((1,0,0)))
   u.normalize();v=tang.cross(u).normalized()
   for k in range(sides):vs.append(p+radii[j]*(u*math.cos(k*2*math.pi/sides)+v*math.sin(k*2*math.pi/sides)))
  inds=[]
  for j in range(len(points)-1):
   for k in range(sides):
    a=j*sides+k;b=j*sides+(k+1)%sides;c=(j+1)*sides+(k+1)%sides;d=(j+1)*sides+k;inds.extend([(a,b,c),(a,c,d)])
  self.poly(vs,inds,mi)
 def leaf(self,p,d,length,width,mi=1,bend=.1):
  d=Vector(d).normalized();p=Vector(p);side=d.cross(Vector((0,0,1)))
  if side.length<.01:side=d.cross(Vector((1,0,0)))
  side.normalize();mid=p+d*length*.47;fold=Vector((0,0,bend))
  points=[p,mid+side*width,mid+fold,p+d*length+Vector((0,0,-bend)),mid-side*width]
  self.poly(points,[(0,1,2),(1,3,2),(2,3,4),(0,2,4)],mi)
 def obj(self):
  mesh=bpy.data.meshes.new(self.name);mesh.from_pydata(self.v,[],self.f);mesh.update();o=bpy.data.objects.new(self.name,mesh);bpy.context.collection.objects.link(o)
  for m in self.mats:mesh.materials.append(m)
  for i,p in enumerate(mesh.polygons):p.material_index=self.mi[i];p.use_smooth=True
  return o

def tree():
 mesh=Mesh('Mangrove tropical broadleaf',[bark]+leaves)
 trunk=[Vector((math.sin(j*.65)*.13,math.cos(j*.45)*.10,j*.72)) for j in range(7)]
 mesh.tube(trunk,[.28*(1-j/8) for j in range(7)],0,9)
 for a in range(8):
  ang=a*math.tau/8;end=Vector((math.cos(ang)*(.8+random.random()*.5),math.sin(ang)*(.8+random.random()*.5),.03));mesh.tube([trunk[1],end*.5+Vector((0,0,.16)),end],[.15,.085,.025],0,6)
 for branch in range(15):
  a=branch*2.39996;h=2.3+branch*.19;start=Vector((.03,0,h));radius=1.9+random.random()*1.3;end=Vector((math.cos(a)*radius,math.sin(a)*radius,h+.7+random.random()*.7));mesh.tube([start,start.lerp(end,.45)+Vector((0,0,.3)),end],[.13,.071,.025],0,7)
  for j in range(5):
   origin=start.lerp(end,.38+j*.15);aa=a+(random.random()-.5)*1.7;length=.8+random.random()*1.0;tip=origin+Vector((math.cos(aa)*length,math.sin(aa)*length,.45+random.random()*.65));mesh.tube([origin,origin.lerp(tip,.5)+Vector((0,0,.1)),tip],[.045,.023,.008],0,5)
   for k in range(4):
    aa2=aa+(random.random()-.5)*2.4;origin2=origin.lerp(tip,.35+k*.19);tip2=origin2+Vector((math.cos(aa2)*(.4+random.random()*.65),math.sin(aa2)*(.4+random.random()*.65),.05+random.random()*.3));mesh.tube([origin2,tip2],[.014,.003],0,4)
    for l in range(10):
     base=origin2.lerp(tip2,.15+l*.085)+Vector(((random.random()-.5)*.3,(random.random()-.5)*.3,(random.random()-.5)*.2));ang=aa2+(1 if l%2 else -1)*(0.65+random.random());direc=Vector((math.cos(ang),math.sin(ang),random.random()*.5-.1));mesh.leaf(base,direc,.4+random.random()*.26,.115+random.random()*.06,1+random.randrange(4),.035)
 return mesh.obj()

def palm():
 mesh=Mesh('Coconut palm',[bark,bark2]+leaves)
 points=[Vector((.0017*j*j,math.sin(j*.3)*.09,j*.42)) for j in range(24)];mesh.tube(points,[.25-j*.0035 for j in range(24)],0,10)
 for j in range(40):
  z=j*.237;idx=z/.42;p=Vector((.0017*idx*idx,math.sin(idx*.3)*.09,z));mesh.tube([p,p+Vector((0,0,.033))],[.25-idx*.0035+.012]*2,1,10)
 top=points[-1];
 for j in range(18):
  a=j*math.tau/11.7;L=3.8+random.random()*1.0;rise=1.2 if j<10 else .3
  def curve(t):return top+Vector((math.cos(a)*L*t,math.sin(a)*L*t,math.sin(t*math.pi)*rise-t*t*(1.35 if j<10 else 2.2)))
  mesh.tube([curve(k/12) for k in range(13)],[.062*(1-k/13) for k in range(13)],2,5)
  for k in range(1,28):
   t=k/29;position=curve(t);sweep=1.35*(math.sin(t*math.pi)**.55)+.1
   for sign in [-1,1]:
    aa=a+sign*(1.0-.15*t);d=Vector((math.cos(aa),math.sin(aa),-.25-.6*t));mesh.leaf(position,d,sweep,.045+(.03*math.sin(t*math.pi)),2+random.randrange(4),.035)
 for j in range(5):
  a=j*math.tau/5;mesh.leaf(top,Vector((math.cos(a)*.3,math.sin(a)*.3,1)),1.7,.13,4,.1)
 return mesh.obj()

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.world.color=(.5,.5,.5);scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.65,.75,.88,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
bpy.ops.object.light_add(type='AREA',location=(-7,-10,18));light=bpy.context.object;light.data.energy=1800;light.data.shape='DISK';light.data.size=8;light.rotation_euler=(Vector((0,0,4))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(12,-20,11));cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
stats={}
for name,func in [('mangrove',tree),('palm',palm)]:
 obj=func();bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj;bpy.context.view_layer.update()
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,name+'.glb'),export_format='GLB',use_selection=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
 bounds=[obj.matrix_world@Vector(c) for c in obj.bound_box];low=Vector(tuple(min(v[i] for v in bounds) for i in range(3)));high=Vector(tuple(max(v[i] for v in bounds) for i in range(3)));center=(low+high)*.5;cam.location=center+Vector((12,-24,4.5));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=max(high.z-low.z,high.x-low.x,high.y-low.y)*1.17;scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
 stats[name]={'bounds_blender':{'low':list(low),'high':list(high)},'triangles':len(obj.data.polygons),'gltf_axis':'Y up; trunk base at origin'};obj.hide_render=True
with open(os.path.join(OUT,'dimensions.json'),'w') as f:json.dump(stats,f,indent=2)
print('ASSETS_COMPLETE',json.dumps(stats))
