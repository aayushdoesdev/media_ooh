import bpy, math, os
from mathutils import Vector
OUT=os.path.abspath('dist/assets/campaigns')

def reset():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.materials):
  if m.users==0:bpy.data.materials.remove(m)

def mat(name,col,rough=.5,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m

def box(n,loc,size,material,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 if bevel:m=o.modifiers.new('Soft edges','BEVEL');m.width=bevel;m.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o

def light(loc,power,size,color=(1,1,1)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.7))-o.location).to_track_quat('-Z','Y').to_euler()

def camera(loc,target,lens=52):
 bpy.ops.object.camera_add(location=loc);c=bpy.context.object;c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;bpy.context.scene.camera=c

def setup(name,w=1280,h=768,transparent=True):
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=80;s.cycles.use_denoising=False;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=OUT+'/'+name;s.world.color=(.19,.23,.25);s.view_settings.view_transform='AgX';s.render.threads_mode='FIXED';s.render.threads=12
reset();bpy.ops.import_scene.gltf(filepath=os.path.abspath('dist/assets/sedan.glb'))
for o in bpy.context.scene.objects:
 if o.type=='MESH':
  for slot in o.material_slots:
   if slot.material and 'Pearl' in slot.material.name:
    slot.material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.33,.43,.47,1)
light((1,-3,6),1000,5,(.8,.92,1));light((-4,1,2),800,4,(.42,.75,.78));light((3,3,5),1500,3,(1,.88,.69));camera((6,-8,3.4),(0,0,.65),50);setup('aster-car.png');bpy.ops.render.render(write_still=True)
reset()
stone=mat('Warm travertine',(.58,.55,.45),.8);wall=mat('Ivory mineral plaster',(.76,.72,.61),.7);glass=mat('Tinted glazing',(.07,.17,.2),.16,.45);wood=mat('Teak screens',(.22,.11,.055),.65);water=mat('Reflective pool',(.045,.27,.3),.13,.4);floor=mat('Sand limestone',(.57,.52,.4),.8)
box('Ground',(0,0,-.25),(45,38,.5),floor)
box('Pool',(0,-7,.02),(13,7,.1),water,.04)
box('Pool lip',(0,-3.45,.12),(14,.6,.25),stone,.04)
box('Lower floor',(0,1,1.65),(12,7,3.3),wall,.1)
box('Upper overhang',(1,1,3.5),(14,9,.4),wall,.08)
box('Upper block',(-1.4,2,5.1),(10,6,3),wall,.12)
box('Roof',(-1.4,2,6.7),(10.6,6.6,.32),stone,.06)
for x in [-4.8,-2.4,0,2.4,4.8]:
 box('Glazing',(x,-2.53,1.7),(2.25,.08,2.8),glass,.025)
 box('Window frame',(x-1.13,-2.59,1.7),(.08,.12,2.9),wood,.01)
for x in [-5.1,-2.6,-.1,2.4]:box('Upper glazing',(x,-1.04,5.2),(2.25,.08,2.45),glass,.02)
box('Upper terrace',(5,1,4.05),(3,7,.2),stone)
for y in [-1.5,-.5,.5,1.5,2.5,3.5]:box('Teak screen',(6.1,y,4.95),(.13,.22,2.6),wood,.025)
# Sculptural loungers and parasol by pool.
for x in [7,8.3]:
 box('Lounger',(x,-4.8,.38),(.8,2,.16),wood,.05)
 o=box('Cushion',(x,-4.3,.66),(.75,.8,.15),wall,.04);o.rotation_euler.x=.32
for loc,scale in [((9,4,0),.8),((-10,3,0),.6)]:
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=os.path.abspath('dist/assets/vegetation/palm.glb'));new=set(bpy.context.scene.objects)-before
 for o in new:
  if o.parent is None:o.scale*=scale;o.location=loc
light((-8,-6,16),3000,8,(1,.87,.68));light((8,-8,9),1200,7,(.7,.84,1));bpy.ops.object.light_add(type='SUN',location=(-10,-5,20));sun=bpy.context.object;sun.data.energy=2.2;sun.data.angle=.1;sun.rotation_euler=(.35,-.5,-.3)
camera((17,-23,12),(0,-1,2),42);setup('tideline-villa.png',1280,768,False);bpy.ops.render.render(write_still=True)
print('CAMPAIGN_RENDERS_READY')
