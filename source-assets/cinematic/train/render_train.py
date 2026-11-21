"""Human-height railway cinematic with an original moving 3D train.
One Cycles CPU process, 4 threads. Default writes draft; --frames renders 48 at 8fps.
The Charni Road plate uses only the upper48%; no baked train enters the background.
"""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Matrix,Vector
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
OUT=ROOT/'public/cinematic/media';OUT.mkdir(parents=True,exist_ok=True)
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
ANIMATE='--frames' in ARGS
NATIVE_FPS=8
TOTAL_FRAMES=NATIVE_FPS*6
sys.path.insert(0,str(HERE))
from detail_v9 import configure_materials, refine_geometry, add_details, ballast_mesh, ballast_surface
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12 if ANIMATE else 24
s.cycles.use_denoising=False;s.cycles.max_bounces=8;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=4
s.cycles.sample_clamp_direct=5;s.cycles.sample_clamp_indirect=.7;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
s.render.threads_mode='FIXED';s.render.threads=4;s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.fps=NATIVE_FPS;s.frame_start=1;s.frame_end=TOTAL_FRAMES;s.render.use_motion_blur=True;s.render.motion_blur_shutter=.35
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.15
s.world.use_nodes=True;w=s.world.node_tree.nodes.get('Background');w.inputs['Color'].default_value=(.52,.64,.73,1);w.inputs['Strength'].default_value=.45
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def P(v):return Vector((v[0],-v[2],v[1]))
def material(name,col,metal=0,rough=.6,weather=True):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 if weather:
  geo=n.new('ShaderNodeTexCoord');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.6;noise.inputs['Detail'].default_value=3;l.new(geo.outputs['Object'],noise.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=tuple(c*.63 for c in col)+(1,);ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(*col,1);l.new(noise.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
  fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=65;fine.inputs['Detail'].default_value=2;l.new(geo.outputs['Object'],fine.inputs['Vector']);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.14;b.inputs['Distance'].default_value=.0015;l.new(fine.outputs['Fac'],b.inputs['Height']);l.new(b.outputs[0],bs.inputs['Normal'])
 info=n.new('ShaderNodeObjectInfo');roughmap=n.new('ShaderNodeMapRange');roughmap.inputs['From Min'].default_value=0;roughmap.inputs['From Max'].default_value=1;roughmap.inputs['To Min'].default_value=max(.05,rough*.94);roughmap.inputs['To Max'].default_value=min(1,rough*1.06);l.new(info.outputs['Random'],roughmap.inputs['Value']);l.new(roughmap.outputs[0],bs.inputs['Roughness'])
 return m
D=json.loads((HERE/'station-meshes.json').read_text())
basecolors={
 'e8e4d9':((.65,.62,.52),.1,.42), 'f5f0e4':((.36,.37,.34),.35,.61),
 'c7c6bc':((.24,.23,.21),0,.94), 'e5e0d2':((.42,.40,.35),0,.9),
 '5b6668':((.09,.13,.14),.8,.38),'aeb5af':((.31,.36,.36),.8,.37),
 '858a86':((.25,.29,.29),.9,.25),'a9aaa2':((.18,.17,.15),0,.98),
 'c1beb2':((.25,.23,.20),0,.95),'283638':((.021,.032,.034),.3,.62),
 '303737':((.014,.020,.019),0,.88),'294748':((.055,.105,.11),.58,.18),
 '80567d':((.30,.105,.24),.15,.34),'e4bd49':((.64,.43,.08),.1,.5),
 'c9ac65':((.51,.35,.09),0,.82),'9b8b6a':((.22,.13,.063),0,.9),
}
mats={}
for k,v in D['materials'].items():
 col,metal,rough=basecolors.get(v['color'],(tuple(int(v['color'][i:i+2],16)/255*.65 for i in (0,2,4)),.0,.7))
 mats[k]=material('Station '+v['color'],col,metal,rough)
 if v['color']=='294748':mats[k].node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.4
 if v['color']=='fff7cf':
  bs=mats[k].node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(1,.77,.41,1);bs.inputs['Emission Strength'].default_value=1.6
DETAIL_MATERIALS=configure_materials(D,mats)
# Merge repeated meshes per material, preserving original split vertices.
buckets={}
for ob in D['objects']:
 g=D['geometries'][ob['geometry']];a=ob['matrix'];M=C@Matrix(tuple(tuple(a[c*4+r] for c in range(4)) for r in range(4)))
 verts=[M@Vector(g['positions'][i:i+3]) for i in range(0,len(g['positions']),3)]
 ind=g['indices'] if g['indices'] is not None else list(range(len(verts)))
 faces=[tuple(ind[j+k] for k in range(3)) for j in range(0,len(ind),3)]
 refined=refine_geometry(ob,D['materials'][ob['material']]['color'],verts,faces)
 if refined is None:continue
 verts,faces,override=refined
 key=(ob['train'],override or ob['material']);b=buckets.setdefault(key,[[],[]]);offset=len(b[0]);b[0].extend(verts);b[1].extend(tuple(offset+k for k in face) for face in faces)
train=bpy.data.objects.new('Animated suburban train',None);bpy.context.collection.objects.link(train)
for (is_train,ma),(verts,faces) in buckets.items():
 mesh=bpy.data.meshes.new(('EMU' if is_train else 'Station')+' mesh');mesh.from_pydata(verts,[],faces);mesh.update();mesh.materials.append(mats[ma])
 for p in mesh.polygons:p.use_smooth=True
 for i in (range(-4,5) if is_train else [0]):
  obj=bpy.data.objects.new(('EMU carriage '+str(i) if is_train else 'Station environment')+' '+D['materials'][ma]['color'],mesh);bpy.context.collection.objects.link(obj)
  if is_train:obj.parent=train;obj.location.y=-i*12.35
# One-car translation gives a seamless geometric loop: frame49 equals frame1.
train.location.y=0;train.keyframe_insert('location',frame=1);train.location.y=-12.35;train.keyframe_insert('location',frame=TOTAL_FRAMES+1)
for fc in train.animation_data.action.fcurves:
 for kp in fc.keyframe_points:kp.interpolation='LINEAR'
def box(name,center,size,ma,bevel=0):
 w,d,h=size[0]/2,size[2]/2,size[1]/2
 vs=[(-w,-d,-h),(w,-d,-h),(w,d,-h),(-w,d,-h),(-w,-d,h),(w,-d,h),(w,d,h),(-w,d,h)]
 fs=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 me=bpy.data.meshes.new(name+' mesh');me.from_pydata(vs,[],fs);me.materials.append(ma)
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.location=P(center)
 if bevel:mod=o.modifiers.new('Edge glints','BEVEL');mod.width=bevel;mod.segments=2
 return o
def rod(name,a,b,r,ma):
 aa,bb=P(a),P(b);length=(bb-aa).length;n=16;vs=[]
 for z in (-length/2,length/2):
  vs.extend((r*math.cos(i*math.tau/n),r*math.sin(i*math.tau/n),z) for i in range(n))
 fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 me=bpy.data.meshes.new(name+' mesh');me.from_pydata(vs,[],fs);me.materials.append(ma)
 for f in list(me.polygons)[2:]:f.use_smooth=True
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.location=(aa+bb)*.5;o.rotation_euler=(bb-aa).to_track_quat('Z','Y').to_euler();return o
# Restrained physical vinyl campaign panels on the lower carriage side.
wrap=material('AD MEDIA midnight vinyl',(.018,.055,.065),0,.48,False)
ink=material('Warm white printed ink',(.91,.91,.84),0,.54,False)
brandcols=[material('Brand magenta',(.68,.035,.31),0,.5,False),material('Brand orange',(.91,.22,.045),0,.5,False),material('Brand cyan',(.04,.57,.65),0,.5,False),material('Brand lime',(.51,.72,.04),0,.5,False)]
for i in range(-4,5):
 zz=i*12.35-2.0
 panel=box('Lower-carriage AD MEDIA vinyl',(-1.413,1.58,zz),(.023,.57,1.92),wrap,.012);panel.parent=train
 for j,col in enumerate(brandcols):
  stripe=box('Brand colour printed strip',(-1.393,1.347,zz+.72-j*.48),(.007,.052,.48),col);stripe.parent=train
 bpy.ops.object.text_add(location=P((-1.393,1.64,zz)));tx=bpy.context.object;tx.name='AD MEDIA carriage lettering';tx.data.body='AD MEDIA';tx.data.align_x='CENTER';tx.data.align_y='CENTER';tx.data.size=.235;tx.data.extrude=0;tx.data.materials.append(ink);tx.rotation_euler=Matrix(((0,0,1),(1,0,0),(0,1,0))).to_euler();tx.parent=train

ballast=ballast_surface(material('Dark fine railbed continuity',(.057,.053,.047),0,1))
box('Earth extending beyond station',(0,-.17,-10),(150,.30,240),ballast)
ballast_mesh(material)
# Patchy platform slabs, joins, hazard edge: the camera is standing on this platform.
platform=DETAIL_MATERIALS['v9platform']
box('Platform continuation',(9.4,.34,52),(7.1,.7,50),platform)
for z in range(-38,80,3):box('Platform slab joint',(9.4,.873,z),(6.8,.009,.009),mats[next(k for k,v in D['materials'].items() if v['color']=='283638')])
# Background architectural set extension; only the TOP48percent of the source.
img=bpy.data.images.load(str(HERE/'inputs/charni-road-ai-concept.webp'));img.pack()
m=bpy.data.materials.new('Upper architectural plate only - no baked train');m.use_nodes=True;n=m.node_tree.nodes;n.clear();tex=n.new('ShaderNodeTexImage');tex.image=img;em=n.new('ShaderNodeEmission');em.inputs['Strength'].default_value=.9;out=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(tex.outputs['Color'],em.inputs['Color']);m.node_tree.links.new(em.outputs[0],out.inputs[0])
cam_pos=Vector((8.5,1.8,18));target=Vector((-3.1,2.25,-1.5));forward=Vector((target.x-cam_pos.x,0,target.z-cam_pos.z)).normalized();right=Vector((-forward.z,0,forward.x));center=cam_pos+forward*95;center.y=24
corners=[center-right*52-Vector((0,24,0)),center+right*52-Vector((0,24,0)),center+right*52+Vector((0,24,0)),center-right*52+Vector((0,24,0))]
mesh=bpy.data.meshes.new('Cropped city background card');mesh.from_pydata([P(v) for v in corners],[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new()
for d,xy in zip(uv.data,[(0,.52),(.50,.52),(.50,1),(0,1)]):d.uv=xy
ob=bpy.data.objects.new('Charni Road upper architecture, zero baked train',mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(m)
# Large OOH campaign board above the far platform, in the centre-right view.
steel=material('Billboard dark structural steel',(.045,.064,.069),.82,.37)
for x in (-5.2,.8):rod('OOH gantry support',(x,0,-17),(x,11.3,-17),.14,steel)
box('OOH frame',(-2.2,9.7,-17),(6.35,3.0,.22),steel,.06)
image=bpy.data.images.load(str(HERE/'inputs/ad-media-campaign.png'));image.pack();ma=material('Live campaign face',(1,1,1),0,.5,False);n=ma.node_tree.nodes;t=n.new('ShaderNodeTexImage');t.image=image;bs=n.get('Principled BSDF');ma.node_tree.links.new(t.outputs['Color'],bs.inputs['Base Color']);ma.node_tree.links.new(t.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.28;bs.inputs['Emission Strength'].driver_add('default_value').driver.expression=f'0.28 + 0.02*sin(2*pi*(frame-1)/{TOTAL_FRAMES})'
mesh=bpy.data.meshes.new('OOH creative plane');mesh.from_pydata([P((-5.27,8.26,-16.87)),P((.87,8.26,-16.87)),P((.87,11.14,-16.87)),P((-5.27,11.14,-16.87))],[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new()
for d,xy in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):d.uv=xy
ob=bpy.data.objects.new('Actual campaign artwork',mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(ma)
add_details(train,box,rod,TOTAL_FRAMES)
# Warm grazing sun and broad skylight; no white studio floor.
d=bpy.data.lights.new('Late afternoon Mumbai sun','SUN');d.energy=2.4;d.angle=math.radians(8);d.color=(1,.80,.61);o=bpy.data.objects.new('Late afternoon Mumbai sun',d);bpy.context.collection.objects.link(o);o.rotation_euler=(P((-3,1,0))-P((12,20,45))).to_track_quat('-Z','Y').to_euler()
d=bpy.data.lights.new('Open sky fill','AREA');d.energy=5600;d.shape='DISK';d.size=20;d.color=(.68,.80,1);o=bpy.data.objects.new('Open sky fill',d);bpy.context.collection.objects.link(o);o.location=P((1,14,16));o.rotation_euler=(P((-2,1,0))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=P(cam_pos));cam=bpy.context.object;cam.name='Human-height platform camera';cam.rotation_euler=(P(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34;cam.data.sensor_width=36;cam.data.clip_end=500;cam.data.dof.use_dof=True;cam.data.dof.focus_distance=21;cam.data.dof.aperture_fstop=8;s.camera=cam
s.frame_set(1);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'train.blend'))
print('TRAIN_MODEL_READY',flush=True)
if ANIMATE:
 frames=Path('/tmp/cinematic-train-v9-frames');frames.mkdir(exist_ok=True);s.render.filepath=str(frames/'frame-');bpy.ops.render.render(animation=True)
else:
 s.render.filepath='/tmp/cinematic-train-v9-draft.png';bpy.ops.render.render(write_still=True);print('TRAIN_DRAFT_READY',flush=True)
