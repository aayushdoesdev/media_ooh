"""Native-24fps street life, using one static render and small foreground passes.
Run Blender -b -t 2 --python source-assets/cinematic/street/render_street.py -- --draft
or --frames. Encoding is handled separately by encode_street.py.
"""
import bpy, sys, math, json
from pathlib import Path
from mathutils import Vector
SRC=Path(__file__).resolve().parent
sys.path.insert(0,str(SRC))
import scene_builder as base
ROOT=base.ROOT;scene=base.scene;cam=base.cam;car=base.root
WORK=Path('/tmp/cinematic-street-v9');WORK.mkdir(exist_ok=True)
CAR=WORK/'car';BIRDS=WORK/'birds'
for p in [CAR,BIRDS]:p.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
scene.render.fps=24;scene.frame_start=1;scene.frame_end=132
scene.cycles.samples=12
scene.render.use_persistent_data=True
scene.render.motion_blur_shutter=.35
# Retain the approved slow path, now sampled at native 24fps.
for action in bpy.data.actions:
 for curve in action.fcurves:
  for point in curve.keyframe_points:
   point.co.x=1+(point.co.x-1)*6
   if curve.data_path=='location' and curve.array_index==2:point.co.y=.007
# Low-resolution plate colors give soft environment reflections without reflecting
# the obsolete printed OOH letters as a sharp word on the car body.
env=next(n for n in scene.world.node_tree.nodes if n.type=='TEX_ENVIRONMENT')
soft=env.image.copy();soft.name='Soft dusk color environment';soft.scale(32,16);soft.pack();env.image=soft
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.48
for light in bpy.data.lights:
 if light.name=='Sunset softbox':light.energy=850;light.size=13;light.color=(1,.58,.29)
 if light.name=='Cloud reflection':light.energy=1200;light.size=16
# Actual red practical light and a very subtle soft road reflection beneath it.
d=bpy.data.lights.new('Tail lamp practical reflected light','AREA');d.energy=4;d.color=(1,.045,.008);d.shape='RECTANGLE';d.size=1.5;d.size_y=.13
o=bpy.data.objects.new(d.name,d);bpy.context.collection.objects.link(o);o.parent=car;o.location=(0,-1.95,.55);o.rotation_euler=(Vector((0,-2.65,0))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=1);spill=bpy.context.object;spill.name='Faint tail-light spill on textured road';spill.parent=car;spill.location=(0,-2.30,.004);spill.scale=(1.8,1.1,1)
m=bpy.data.materials.new('Subtle red practical reflection');m.use_nodes=True;n=m.node_tree.nodes;n.clear();uv=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeVectorMath');v.operation='DISTANCE';v.inputs[1].default_value=(.5,.5,0);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=0;r.color_ramp.elements[0].color=(.025,.025,.025,1);r.color_ramp.elements[1].position=.58;r.color_ramp.elements[1].color=(0,0,0,1);transparent=n.new('ShaderNodeBsdfTransparent');em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(.65,.012,.003,1);em.inputs[1].default_value=.55;mix=n.new('ShaderNodeMixShader');out=n.new('ShaderNodeOutputMaterial');L=m.node_tree.links;L.new(uv.outputs['UV'],v.inputs[0]);L.new(v.outputs[1],r.inputs[0]);L.new(r.outputs[0],mix.inputs[0]);L.new(transparent.outputs[0],mix.inputs[1]);L.new(em.outputs[0],mix.inputs[2]);L.new(mix.outputs[0],out.inputs[0]);spill.data.materials.append(m);spill.visible_shadow=False
# Two small distant gull silhouettes, with real wing motion. They are composited
# through a photographic sky holdout, so palms occlude them rather than melting.
bird_objects=[]
birdmat=bpy.data.materials.new('Distant gull dusk silhouette');birdmat.use_nodes=True;bn=birdmat.node_tree.nodes;bn.clear();be=bn.new('ShaderNodeEmission');be.inputs[0].default_value=(.07,.065,.055,1);bo=bn.new('ShaderNodeOutputMaterial');birdmat.node_tree.links.new(be.outputs[0],bo.inputs[0])
bpy.context.view_layer.update();vf=cam.data.view_frame(scene=scene);left=min(v.x for v in vf);right=max(v.x for v in vf);bottom=min(v.y for v in vf);top=max(v.y for v in vf);depth=vf[0].z

def at_pixel(x,y,distance=100):
 ray=cam.matrix_world.to_3x3()@Vector((left+(right-left)*x/1280,bottom+(top-bottom)*(1-y/720),depth));return cam.location+ray*((distance-cam.location.y)/ray.y)
for index,(start,end) in enumerate([((175,92),(240,130)),((166,74),(228,112))]):
 root=bpy.data.objects.new('Distant coastal gull '+str(index+1),None);bpy.context.collection.objects.link(root);bird_objects.append(root);root.location=at_pixel(*start);root.keyframe_insert('location',frame=1);root.location=at_pixel(*end);root.keyframe_insert('location',frame=132);root.rotation_euler.x=.45
 bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=4,radius=1);body=bpy.context.object;body.name='Gull body';body.parent=root;body.location=(0,0,0);body.scale=(.07,.19,.045);body.data.materials.append(birdmat);bird_objects.append(body)
 for side in [-1,1]:
  mesh=bpy.data.meshes.new('Gull flexible wing');mesh.from_pydata([(0,-.08,0),(side*.25,-.08,.01),(side*.52,-.03,-.02),(side*.29,.12,0),(0,.08,0)],[],[(0,1,2,3,4)]);mesh.update();wing=bpy.data.objects.new('Gull wing',mesh);bpy.context.collection.objects.link(wing);wing.parent=root;wing.data.materials.append(birdmat);bird_objects.append(wing);driver=wing.driver_add('rotation_euler',1).driver;driver.expression=f'{side}*(0.22+0.38*sin(frame*0.56+{index*1.7}))'
 for fc in root.animation_data.action.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
scene.frame_set(43)
# Save a complete inspectable scene; pass isolation below affects only rendering.
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'street.blend'),compress=True)
meta={'version':9,'sourcePlate':'47-juhu-tara-road.webp','sourceType':'supplied AI architectural concept plate, static','renderedGeometry':'licensed CarConcept, contact shadow, faint moving tail-light spill, two wing-animated gulls, matched AD MEDIA display','nativeFrames':132,'nativeFps':24,'deliveryFrames':144,'deliveryFps':24,'durationSeconds':6,'interpolation':'none; 132 native rendered foreground frames plus 12-frame final hold','samplesPerPixel':12,'camera':'locked human-height matched perspective','passes':{'static':'rendered once','carCrop':[190,390,490,650],'birdsCrop':[150,50,275,155]},'loop':'disabled; play once and hold','vehicleAsset':'CarConcept ©2024 Darmstadt Graphics Group GmbH, model/textures Eric Chadwick, CC BY 4.0','vehicleSource':'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept','vehicleAdaptations':'orientation, graphite paint, animation, softer dusk lighting and practical reflections'}
(SRC/'README.json').write_text(json.dumps(meta,indent=2)+'\n')
original={obj:obj.hide_render for obj in scene.objects}
car_objects=set([car]+list(car.children_recursive));birds_set=set(bird_objects)

def isolate(kind):
 for obj,hidden in original.items():
  obj.hide_render=hidden
  if obj in birds_set:obj.hide_render=kind!='birds'
  elif obj in car_objects or obj==base.ground:obj.hide_render=kind!='car'
  elif obj==base.board:obj.hide_render=kind!='static'
  elif obj.type=='LIGHT':obj.hide_render=kind=='birds'
 scene.use_nodes=kind=='static'
 scene.render.use_border=kind!='static';scene.render.use_crop_to_border=kind!='static'
 if kind!='static':
  x0,y0,x1,y1=meta['passes']['carCrop' if kind=='car' else 'birdsCrop'];scene.render.border_min_x=x0/1280;scene.render.border_max_x=x1/1280;scene.render.border_min_y=(720-y1)/720;scene.render.border_max_y=(720-y0)/720
 scene.cycles.samples=12 if kind=='car' else (8 if kind=='birds' else 32)

def render(path):
 scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
isolate('static');render(WORK/'background.png')
frames=range(1,133) if '--frames' in args else [1]
for kind,folder in [('car',CAR),('birds',BIRDS)]:
 isolate(kind)
 for f in frames:scene.frame_set(f);render(folder/f'{f:04d}.png')
print('STREET_NATIVE_PASSES_COMPLETE',flush=True)
