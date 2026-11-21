import bpy, math, os
from mathutils import Vector
OUT=os.path.abspath('dist/assets/campaigns')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,r=.3,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=metal;return m
body=mat('ASTER pearlescent blue silver',(.29,.43,.47),.2,.72);glass=mat('Smoked panoramic glass',(.012,.025,.031),.12,.6);rubber=mat('Tyre rubber',(.012,.015,.016),.8);chrome=mat('Forged alloy',(.25,.31,.34),.23,.9);dark=mat('Lower aero trim',(.02,.027,.029),.35);led=mat('LED optics',(.75,.95,1),.12,.3);red=mat('Rear lamps',(.48,.018,.016),.2)
def cube(n,l,d,m,b=.03):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);be=o.modifiers.new('Soft transitions','BEVEL');be.width=b;be.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o

def loft(n,rings,m,sub=2):
 verts=[];N=len(rings[0][1])
 for y,points in rings:
  verts +=[(x,y,z) for x,z in points]
 faces=[]
 for i in range(len(rings)-1):
  for k in range(N):faces.append((i*N+k,i*N+(k+1)%N,(i+1)*N+(k+1)%N,(i+1)*N+k))
 faces.append(tuple(range(N-1,-1,-1)));faces.append(tuple((len(rings)-1)*N+k for k in range(N)))
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 for p in mesh.polygons:p.use_smooth=True
 if sub:su=o.modifiers.new('Subdivided bodywork','SUBSURF');su.levels=sub;su.render_levels=sub
 return o
rings=[]
for y,w,t,b in [(-2.45,.59,.61,.38),(-2.3,.82,.70,.32),(-1.95,.94,.79,.30),(-1.45,.99,.88,.28),(-.9,.98,.84,.29),(.3,.97,.84,.29),(1.45,1,.92,.3),(2.05,.9,.83,.33),(2.38,.75,.73,.4)]:
 rings.append((y,[(0,t),(.70*w,t+.015),(.95*w,t-.08),(w,.57),(.91*w,b),(-.91*w,b),(-w,.57),(-.95*w,t-.08),(-.70*w,t+.015)]))
loft('Continuous sculpted body',rings,body)
loft('Glass canopy',[(y,[(-w,.82),(-w*.88,z-.06),(-w*.57,z),(w*.57,z),(w*.88,z-.06),(w,.82)]) for y,w,z in [(-1.1,.76,.89),(-.42,.72,1.47),(.54,.70,1.48),(1.28,.77,.93)]],glass,2)
# Roof centre allows the dark side glazing to read as real separate surfaces.
loft('Floating roof',[(y,[(-w,z-.04),(-w,z),(w,z),(w,z-.04)]) for y,w,z in [(-.33,.55,1.445),(.0,.57,1.5),(.5,.54,1.46),(.72,.48,1.34)]],body,2)
for x in [-.94,.94]:
 for y in [-1.48,1.5]:
  bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=(x,y,.43),rotation=(0,math.pi/2,0),major_radius=.287,minor_radius=.102);bpy.context.object.data.materials.append(rubber)
  bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.247,depth=.22,location=(x,y,.43),rotation=(0,math.pi/2,0));bpy.context.object.data.materials.append(chrome)
  side=x+(.12 if x>0 else -.12)
  bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.205,depth=.025,location=(side,y,.43),rotation=(0,math.pi/2,0));bpy.context.object.data.materials.append(dark)
  for a in range(5):
   ang=a*math.tau/5;o=cube('Alloy spoke',(side,y+math.sin(ang)*.105,.43+math.cos(ang)*.105),(.035,.045,.22),chrome,.012);o.rotation_euler.x=-ang
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.055,location=(side,y,.43));bpy.context.object.data.materials.append(chrome)
# Restrained slim lamps and grille, sill strips, rear ribbon and mirrors.
for x in [-.55,.55]:
 cube('Headlamp',(x,-2.30,.66),(.42,.045,.065),led,.025)
 cube('Rear ribbon',(x,2.22,.70),(.48,.055,.06),red,.02)
cube('Intake',(0,-2.34,.47),(1.05,.09,.10),dark,.04)
for x in [-1,1]:
 cube('Sill',(x*.94,.05,.33),(.06,2.25,.08),dark,.025)
 cube('Mirror stem',(x*.88,-.36,1.02),(.21,.055,.06),dark,.02)
 cube('Wing mirror',(x*1.01,-.37,1.055),(.22,.26,.10),body,.045)
 cube('Door handle',(x*.978,.25,.81),(.026,.22,.025),chrome,.008)
# Apply modifiers before export so the production GLB keeps the sculpted shape.
for o in list(bpy.context.scene.objects):
 if o.type=='MESH':
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for m in list(o.modifiers):
   try:bpy.ops.object.modifier_apply(modifier=m.name)
   except:pass
  o.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT+'/aster-vehicle.glb',export_format='GLB')
def light(l,power,size,col):
 bpy.ops.object.light_add(type='AREA',location=l);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;o.rotation_euler=(Vector((0,0,.7))-o.location).to_track_quat('-Z','Y').to_euler()
light((1,-3,6),1300,5,(.8,.92,1));light((-4,1,2),1000,4,(.42,.75,.78));light((3,3,5),1800,3,(1,.88,.69))
bpy.ops.object.camera_add(location=(5.8,-7.7,3.0));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.6))-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=48
s=bpy.context.scene;s.camera=c;s.render.engine='CYCLES';s.cycles.samples=80;s.cycles.use_denoising=False;s.render.resolution_x=1280;s.render.resolution_y=768;s.render.resolution_percentage=100;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=OUT+'/aster-car.png';s.world.color=(.16,.21,.24);s.view_settings.view_transform='AgX';s.render.threads_mode='FIXED';s.render.threads=12;bpy.ops.render.render(write_still=True)
