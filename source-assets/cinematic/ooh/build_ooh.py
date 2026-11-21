"""Build the static engineered coastal background for the native vehicle composite."""
import bpy,math,random,sys,time,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3];OUT=ROOT/'public/cinematic/media';SRC=Path(__file__).resolve().parent
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];DRAFT='--draft' in ARGS
random.seed(43)
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'source-assets/studio-scene.blend'))
s=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
s.render.threads_mode='FIXED';s.render.threads=3
for o in list(s.objects):
 if o.type in ('LIGHT','CAMERA') or 'studio' in o.name.lower() or 'cyclorama' in o.name.lower() or 'Seamless mineral floor' in o.name:bpy.data.objects.remove(o,do_unlink=True)
# The existing physical billboard remains, moved into a newly built coastal environment.
for o in list(s.objects):o.location.x+=3.5
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12 if DRAFT else 20;s.cycles.use_denoising=False;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2;s.cycles.transmission_bounces=1;s.cycles.use_persistent_data=True;s.cycles.sample_clamp_direct=5;s.cycles.sample_clamp_indirect=.7;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100;s.render.fps=24;s.frame_start=1;s.frame_end=1;s.render.image_settings.file_format='JPEG';s.render.image_settings.color_mode='RGB';s.render.image_settings.quality=93;s.render.film_transparent=False
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.15
s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.32,.43,.58,1);bg.inputs['Strength'].default_value=.65

def material(name,col,rough=.7,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;return m

def box(name,loc,scale,mat,bevel=0):
 x,y,z=[v/2 for v in scale];me=bpy.data.meshes.new(name);me.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);me.materials.append(mat);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.location=loc
 if bevel:mod=o.modifiers.new('Small manufactured edge','BEVEL');mod.width=bevel;mod.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o

def rod(name,a,b,r,mat):
 d=Vector(b)-Vector(a);N=10;vs=[(math.cos(i*math.tau/N)*r,math.sin(i*math.tau/N)*r,z)for z in [-d.length/2,d.length/2]for i in range(N)];fs=[(i,(i+1)%N,N+(i+1)%N,N+i)for i in range(N)]+[tuple(reversed(range(N))),tuple(range(N,2*N))];me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.materials.append(mat);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.location=(Vector(a)+Vector(b))/2;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o

# The street, seawall, water and street furniture are physical geometry.
asphalt=material('Charcoal aggregate asphalt',(.18,.2,.21),.83)
im=bpy.data.images.load(str(ROOT/'public/experience/world-assets/asphalt-color.jpg'),check_existing=True);im.pack();n=asphalt.node_tree.nodes;l=asphalt.node_tree.links;t=n.new('ShaderNodeTexImage');t.image=im;uv=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(12,12,12);l.new(uv.outputs['Generated'],mp.inputs['Vector']);l.new(mp.outputs['Vector'],t.inputs['Vector']);l.new(t.outputs['Color'],n.get('Principled BSDF').inputs['Base Color'])
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.11;bump.inputs['Distance'].default_value=.025;l.new(t.outputs['Color'],bump.inputs['Height']);l.new(bump.outputs[0],n.get('Principled BSDF').inputs['Normal'])
concrete=material('Warm weathered promenade concrete',(.35,.34,.29),.88);paving=material('Stone promenade slabs',(.28,.28,.25),.92);paint=material('Weathered lane paint',(.67,.66,.57),.76);steel=material('Seawall dark steel',(.1,.14,.14),.48,.55)
# Fine aggregate and irregular slab colour remain visible after denoising.
for mat in [concrete,paving]:
 n=mat.node_tree.nodes;l=mat.node_tree.links;b=n.get('Principled BSDF');tc=n.new('ShaderNodeTexCoord');no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=18;no.inputs['Detail'].default_value=3;l.new(tc.outputs['Object'],no.inputs['Vector']);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.22,.22,.20,1);r.color_ramp.elements[1].color=(.42,.40,.34,1);l.new(no.outputs['Fac'],r.inputs[0]);l.new(r.outputs['Color'],b.inputs['Base Color']);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.18;bu.inputs['Distance'].default_value=.012;l.new(no.outputs['Fac'],bu.inputs['Height']);l.new(bu.outputs[0],b.inputs['Normal'])
box('Full coastal road',(-4,-17,-.16),(220,24,.3),asphalt)
box('Promenade',(-9,6,-.2),(210,25,.4),paving)
for x in range(-90,95,7):
 for y in [-21,-14]:box('Road broken line',(x,y,.005),(3,.14,.012),paint)
for x in range(-60,91,3):
 box('Raised curb',(x,-4.55,.15),(2.9,.45,.3),concrete,.03)
 for y in [0,3,6,9,12]:box('Promenade paving joint',(x,y,.008),(.022,2.8,.012),concrete)
box('Seawall coping',(-9,18,.5),(210,.75,1),concrete,.05)
for x in range(-90,95,4):rod('Seawall upright',(x,18.05,1),(x,18.05,2.05),.045,steel)
for z in [1.1,1.55,2.05]:rod('Seawall horizontal',(-100,18.05,z),(100,18.05,z),.035,steel)
water=material('Arabian sea',(.1,.22,.28),.22,.25);wn=water.node_tree.nodes;wl=water.node_tree.links;noise=wn.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3.5;noise.inputs['Detail'].default_value=2;wave=wn.new('ShaderNodeBump');wave.inputs['Strength'].default_value=.23;wave.inputs['Distance'].default_value=.09;wl.new(noise.outputs['Fac'],wave.inputs['Height']);wl.new(wave.outputs[0],wn.get('Principled BSDF').inputs['Normal']);box('Physical moving tidal surface',(-50,62,-.32),(180,86,.3),water)
# Waterfront palms imported as actual meshes, restrained to the shot edges.
try:
 before=set(s.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/experience/assets/vegetation/palm.glb'));parts=list(set(s.objects)-before);parent=bpy.data.objects.new('Palm avenue group',None);bpy.context.collection.objects.link(parent)
 for o in parts:
  if o.parent not in parts:o.parent=parent
 coords=[v.co for o in parts if o.type=='MESH' for v in o.data.vertices];h=max((v.z for v in coords),default=10)-min((v.z for v in coords),default=0);parent.scale=(1.1,1.1,1.1);parent.location=(-17,5,0)
 for x,y in [(-29,7),(24,10),(39,12)]:
  p2=parent.copy();p2.name='Palm avenue';bpy.context.collection.objects.link(p2);p2.location=(x,y,0)
  for o in parts:
   if o.type=='MESH':du=o.copy();du.data=o.data;bpy.context.collection.objects.link(du);du.parent=p2
except Exception as e:print('PALM_NOTE',e)
# Brand campaign artwork on the engineered sign.
campaign_material=None
for m in bpy.data.materials:
 if 'campaign printed' in m.name:
  for node in m.node_tree.nodes:
   if node.type=='TEX_IMAGE':node.image=bpy.data.images.load(str(ROOT/'source-assets/cinematic/ad-media-campaign.png'),check_existing=True);node.image.pack()
  campaign_material=m
  b=m.node_tree.nodes.get('Principled BSDF')
  b.inputs['Emission Strength'].default_value=.32
# Low warm sunset key, blue sky fill, modest physical aerial perspective.
def area(name,loc,target,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
area('Sunset soft warm key',(-28,-12,29),(3,0,6),22000,18,(1,.64,.37));area('Cool open sky',(20,-15,28),(0,0,5),11000,26,(.49,.67,1))
d=bpy.data.lights.new('Late sun','SUN');d.energy=1.3;d.angle=.12;d.color=(1,.59,.31);sun=bpy.data.objects.new('Late sun',d);bpy.context.collection.objects.link(sun);sun.rotation_euler=(.7,-.5,-.8)
bpy.ops.object.camera_add(location=(14,-34,7.0));cam=bpy.context.object;cam.name='Coastal slow dolly';cam.data.lens=35;cam.data.sensor_width=36;cam.data.clip_end=400;s.camera=cam
focus=Vector((.5,1,5.9));cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(focus-cam.location).length;cam.data.dof.aperture_fstop=9
sys.path.insert(0,str(SRC))
from environment_detail import upgrade
upgrade(s,box,rod,material)
s.frame_set(1);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(SRC/'environment.blend'),compress=True)
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(SRC/'background.png');bpy.ops.render.render(write_still=True);print('OOH_ENVIRONMENT_READY',flush=True)
