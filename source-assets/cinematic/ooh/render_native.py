"""Render a native24fps licensed car and shadow over a clean coastal environment."""
from pathlib import Path
import bpy,math,sys,time
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3];SRC=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.open_mainfile(filepath=str(SRC/'environment.blend'))
s=bpy.context.scene;bpy.context.preferences.filepaths.save_version=0
s.render.threads_mode='FIXED';s.render.threads=6;s.cycles.samples=20;s.cycles.use_denoising=False;s.render.use_border=False;s.render.use_crop_to_border=False;s.use_nodes=False
s.frame_set(1);cam=s.camera;cam.animation_data_clear()
# Remove all old vehicle geometry. The final licensed vehicle is loaded below.
old_cars=[o for o in list(s.objects) if o.type=='EMPTY' and ('hatchback' in o.name.lower() or 'Animated coastal vehicle' in o.name)]
for o in old_cars:
 for child in list(o.children_recursive):bpy.data.objects.remove(child,do_unlink=True)
 bpy.data.objects.remove(o,do_unlink=True)
for m in bpy.data.materials:
 if m.node_tree and m.node_tree.animation_data:m.node_tree.animation_data_clear()
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=False
base=SRC/'background.png'
if not base.exists() or '--base' in args:
 s.render.filepath=str(base);bpy.ops.render.render(write_still=True);print('CLEAN_BACKGROUND_READY',flush=True)
# The background is packed so the source project does not depend on /tmp.
background=bpy.data.images.load(str(base),check_existing=True);background.pack()
for o in list(s.objects):
 if o.type not in ('LIGHT','CAMERA') and o.name!='Full coastal road':o.hide_render=True
road=bpy.data.objects.get('Full coastal road');road.is_shadow_catcher=True
# Preserve the approved foreground bounce/shadow material across static set revisions.
original_road=bpy.data.materials.get('Charcoal aggregate asphalt')
if original_road:
 road.data.materials.clear();road.data.materials.append(original_road)
before=set(s.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'source-assets/cinematic/assets/CarConcept.glb'));parts=list(set(s.objects)-before)
car=bpy.data.objects.new('Native24fps licensed concept car',None);bpy.context.collection.objects.link(car)
for o in parts:
 if o.parent not in parts:o.parent=car
# Use the model author's graphite option; preserve all physical surface textures.
for o in parts:
 if o.type=='MESH':
  for slot in o.material_slots:
   if slot.material:
    name=slot.material.name
    if 'Carmine' in name:
     candidate=bpy.data.materials.get(name.replace('Carmine','Graphite'))
     if candidate:slot.material=candidate
car.rotation_euler.z=math.pi/2
car.location=(-32,-11,.1593);car.keyframe_insert('location',frame=1)
car.location=(40,-11,.1593);car.keyframe_insert('location',frame=145)
for fc in car.animation_data.action.fcurves:
 for k in fc.keyframe_points:k.interpolation='LINEAR'
s.render.fps=24;s.frame_start=1;s.frame_end=144;s.cycles.samples=8;s.cycles.max_bounces=5;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=3
s.render.film_transparent=True;s.render.use_motion_blur=True;s.render.motion_blur_shutter=.28
# Existing softboxes provide highlights; the supplied coast image adds natural reflected colour.
w=s.world.node_tree;bg=w.nodes.get('Background');env=w.nodes.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(str(ROOT/'public/visuals/full/51-worli-seaface-promenade.webp'),check_existing=True);env.image=env.image.copy();env.image.scale(512,256);env.image.pack();w.links.new(env.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=.55
# Static-background sky changes must not recolour the approved vehicle pass.
w.links.new(bg.outputs[0],w.nodes.get('World Output').inputs['Surface'])
# Camera is locked; only the bottom35% contains moving geometry or its shadow.
s.render.use_border=True;s.render.use_crop_to_border=True;s.render.border_min_x=0;s.render.border_max_x=1;s.render.border_min_y=0;s.render.border_max_y=.35
s.frame_set(72);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'ooh.blend'),compress=True)
frames=Path('/tmp/cinematic-ooh-native');frames.mkdir(exist_ok=True)
if '--frames' in args:
 start=int(args[args.index('--start')+1]) if '--start' in args else 1
 for f in range(start,145):
  s.frame_set(f);s.render.filepath=str(frames/f'{f:04}.png');start=time.time();bpy.ops.render.render(write_still=True);print('NATIVE_FRAME',f,round(time.time()-start,2),flush=True)
else:
 s.render.filepath='/tmp/ooh-native-draft.png';start=time.time();bpy.ops.render.render(write_still=True);print('NATIVE_BENCHMARK_SECONDS',time.time()-start,flush=True)
