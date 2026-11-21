"""Original full-scale advertising structure, Cycles studio photography.
Run: blender -b -t 8 --python source-assets/render_billboard.py -- --night
Three coordinates are mapped as (x, -z, y) into Blender.
"""
import bpy, math, json, os, sys
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'studio'
OUT.mkdir(parents=True, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
DO_NIGHT = '--night' in ARGS
DRAFT = '--draft' in ARGS
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for data in list(bpy.data.materials): bpy.data.materials.remove(data)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 16 if DRAFT else 64
scene.cycles.use_denoising = False
scene.cycles.sample_clamp_direct = 8
scene.cycles.sample_clamp_indirect = 2
scene.cycles.max_bounces = 8
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 4
scene.cycles.transmission_bounces = 4
scene.render.resolution_x = 1200
scene.render.resolution_y = 900
scene.render.resolution_percentage = 50 if DRAFT else 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 95
scene.render.film_transparent = False
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .2
scene.render.image_settings.color_mode = 'RGB'
scene.render.threads_mode = 'FIXED'; scene.render.threads = 8
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.72,.77,.82,1)
background.inputs['Strength'].default_value = .48

def p(v): return Vector((v[0],-v[2],v[1]))
def mat(name,color,metal=0,rough=.5):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 return m

def textured_metal(name,dark,light,rough=.37):
 m=mat(name,dark,.88,rough);n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=11;tex.inputs['Detail'].default_value=3;tex.inputs['Roughness'].default_value=.72
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.18;ramp.color_ramp.elements[0].color=(*dark,1);ramp.color_ramp.elements[1].position=.82;ramp.color_ramp.elements[1].color=(*light,1)
 l.new(tex.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
 fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=290;fine.inputs['Detail'].default_value=2
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.009
 l.new(fine.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],bs.inputs['Normal'])
 return m
steel=textured_metal('Charcoal structural steel, fine mill finish',(.075,.094,.106),(.16,.19,.20),.31)
galvanized=textured_metal('Hot dip galvanized zinc crystal variation',(.28,.32,.34),(.61,.65,.65),.34)
edgeMetal=textured_metal('Machined zinc bolt heads',(.38,.41,.43),(.70,.74,.76),.24)
black=mat('Carbon black polymer / sealed back panel',(.015,.021,.026),.13,.47)
rubber=mat('Elastomer gasket',(.009,.014,.016),0,.82)
white=mat('Powder-coated camera shell',(.63,.68,.69),.25,.38)
glass=mat('Smoked optical glass',(.009,.024,.034),.48,.11)
bs=glass.node_tree.nodes.get('Principled BSDF');bs.inputs['Coat Weight'].default_value=.55;bs.inputs['Coat Roughness'].default_value=.10
concrete=mat('Cast ivory footing',(.61,.59,.54),0,.81)
floor=mat('Warm mineral studio floor',(.76,.75,.70),0,.84)
floor.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.18
n=floor.node_tree.nodes;l=floor.node_tree.links
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=75;noise.inputs['Detail'].default_value=2
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.07;bump.inputs['Distance'].default_value=.008
l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],n.get('Principled BSDF').inputs['Normal'])

def finish(obj,material,bevel=0):
 obj.data.materials.append(material)
 if bevel:
  mod=obj.modifiers.new('Soft fabricated edge', 'BEVEL');mod.width=bevel;mod.segments=3
  mod=obj.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=40
 return obj

def box(name,center,size,material,bevel=.015):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p(center));o=bpy.context.object;o.name=name;o.dimensions=(size[0],size[2],size[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,material,bevel)

def rod(name,a,b,radius,material,vertices=16):
 va,vb=p(a),p(b);d=vb-va
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=d.length,location=(va+vb)*.5);o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
 for poly in o.data.polygons: poly.use_smooth=True
 return finish(o,material,.006 if radius>.025 else .002)

def beam(name,a,b,width,depth,material=steel):
 va,vb=p(a),p(b);d=vb-va
 bpy.ops.mesh.primitive_cube_add(size=1,location=(va+vb)*.5);o=bpy.context.object;o.name=name;o.dimensions=(width,depth,d.length);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return finish(o,material,.014)

def bolt(name,x,y,z,axis='y',radius=.045,length=.055):
 delta={'y':(0,length,0),'z':(0,0,length),'x':(length,0,0)}[axis]
 rod(name,(x,y,z),(x+delta[0],y+delta[1],z+delta[2]),radius,edgeMetal,6)
 # Machined washer catches a narrow specular highlight beneath the hexagon.
 dd=tuple(d*.15 for d in delta)
 rod(name+' washer',(x-dd[0],y-dd[1],z-dd[2]),(x+dd[0],y+dd[1],z+dd[2]),radius*1.42,galvanized,20)

# Seamless floor with individually cast pads and visible steel mounting bolts.
box('Seamless mineral floor',(0,-.11,0),(240,.2,240),floor,0)
# A physically curved studio cyclorama removes the world/floor horizon.
profile=[(-18.0,-.01)]
for i in range(1,49):
 theta=(math.pi/2)*(i/48)
 profile.append((-18-15*math.sin(theta),15*(1-math.cos(theta))-.01))
profile.append((-33,100))
verts=[]
for z,y in profile:
 verts.extend([p((-160,y,z)),p((160,y,z))])
faces=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(profile)-1)]
mesh=bpy.data.meshes.new('Continuous curved cyclorama surface');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('Seamless curved studio sweep',mesh);bpy.context.collection.objects.link(obj);finish(obj,floor)
for poly in mesh.polygons: poly.use_smooth=True

for x in (-4.8,4.8):
 box('Cast foundation pedestal',(x,.08,-.18),(1.65,.17,1.55),concrete,.055)
 box('25mm welded steel footplate',(x,.205,-.18),(1.25,.065,1.15),steel,.018)
 for dx in (-.45,.45):
  for dz in (-.38,.38):
   rod('Anchor bolt threaded stud',(x+dx,.215,-.18+dz),(x+dx,.36,-.18+dz),.035,edgeMetal,16)
   bolt('Anchor stud hex nut',x+dx,.28,-.18+dz,'y',.075,.07)
 # True H section: wide flanges and thin web, with visible internal corners.
 box('H-column left flange',(x-.245,2.75,-.22),(.08,5.04,.66),steel,.012)
 box('H-column right flange',(x+.245,2.75,-.22),(.08,5.04,.66),steel,.012)
 box('H-column web',(x,2.75,-.22),(.42,5.04,.07),steel,.008)
 box('Welded top saddle',(x,5.20,-.22),(.85,.14,.91),galvanized,.018)
 for dy in (.57,4.70):
  box('Column splice plate',(x,dy,.135),(.60,.47,.045),galvanized,.009)
  for dx in (-.19,.19):
   for oy in (-.12,.12):bolt('Splice fastener',x+dx,dy+oy,.158,'z',.037,.038)
 # Stiffener plates at foundation toe.
 for sx in (-1,1):
  verts=[p((x+sx*.28,.24,-.55)),p((x+sx*.28,.96,-.20)),p((x+sx*.28,.24,.16))]
  mesh=bpy.data.meshes.new('Triangular stiffener mesh');mesh.from_pydata(verts,[],[(0,1,2)]);mesh.update();obj=bpy.data.objects.new('Footplate triangular gusset',mesh);bpy.context.collection.objects.link(obj);finish(obj,steel)
  solid=obj.modifiers.new('10mm steel','SOLIDIFY');solid.thickness=.014

# Independent face backing and perimeter frame. Front face is EXACT Three z=.42.
box('Continuous weatherproof rear cassette',(0,9,.23),(16.06,8.06,.30),black,.035)
for y in (4.88,13.12):box('Face horizontal perimeter extrusion',(0,y,.38),(16.46,.20,.24),galvanized,.024)
for x in (-8.13,8.13):box('Face vertical perimeter extrusion',(x,9,.38),(.20,8.06,.24),galvanized,.024)
for y in (4.988,13.012):box('Face edge black gasket',(0,y,.419),(16.04,.024,.019),rubber,.004)
for x in (-8.012,8.012):box('Face edge black gasket',(x,9,.419),(.024,8.02,.019),rubber,.004)

# High-resolution photographic creative, planar UVs, matte printed substrate.
creativePath=ROOT/'public/experience/assets/campaigns/aster.jpg'
image=bpy.data.images.load(str(creativePath));image.colorspace_settings.name='sRGB';image.pack()
creative=mat('ASTER campaign printed tension face',(1,1,1),0,.48)
n=creative.node_tree.nodes;l=creative.node_tree.links;bs=n.get('Principled BSDF')
tex=n.new('ShaderNodeTexImage');tex.image=image;tex.interpolation='Linear';l.new(tex.outputs['Color'],bs.inputs['Base Color']);l.new(tex.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.14
# Plane ordering and UVs retain the original image orientation.
verts=[p((-8,5,.42)),p((8,5,.42)),p((8,13,.42)),p((-8,13,.42))]
mesh=bpy.data.meshes.new('Precise 16m by 8m creative plane');mesh.from_pydata(verts,[],[(0,1,2,3)]);mesh.update();uv=mesh.uv_layers.new(name='UVMap')
for loop,coord in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=coord
face=bpy.data.objects.new('Creative face front z 0.42',mesh);bpy.context.collection.objects.link(face);finish(face,creative)

# Welded rear lattice is physically deep and exposed at the sides.
for z in (-.45,-1.05):
 for y in (5.12,12.89):box('Rear lattice perimeter horizontal',(0,y,z),(16.13,.16,.16),steel,.014)
 for x in (-7.98,7.98):box('Rear lattice vertical boundary',(x,9,z),(.16,7.88,.16),steel,.014)
 for x in (-4.8,0,4.8):box('Lattice structural upright',(x,9,z),(.18,7.82,.18),steel,.016)
 for y in (7.1,9.1,11.1):box('Horizontal carrier rail',(0,y,z),(16,.115,.14),galvanized,.012)
for x in (-8.0,-4.8,0,4.8,8.0):
 for y in (5.1,7.1,9.1,11.1,12.9):
  beam('Frame depth spacer',(x,y,-1.05),(x,y,.10),.09,.09,galvanized)
 for y in (5.1,7.1,9.1,11.1):beam('Side diagonal lattice',(x,y,-1.05),(x,min(y+2,12.9),.03),.055,.055,galvanized)
for xa,xb in ((-7.95,-4.8),(-4.8,0),(0,4.8),(4.8,7.95)):
 for ya,yb in ((5.15,9.0),(9.0,12.85)):
  beam('Rear crossed wind brace',(xa,ya,-1.11),(xb,yb,-1.11),.065,.065,galvanized)
  beam('Rear crossed wind brace',(xb,ya,-1.11),(xa,yb,-1.11),.065,.065,galvanized)
for x in (-4.8,4.8):
 beam('Splayed underside support',(x,3.55,-.22),(x*1.47,5.13,-.60),.18,.18,steel)
 beam('Lower rear bracket',(x,4.35,-.20),(x,5.15,-1.08),.13,.13,steel)
for x in (-8.13,8.13):
 for y in (5.35,6.9,8.45,10,11.55,12.65):bolt('Perimeter frame fastener',x,y,.505,'z',.025,.019)
for y in (4.88,13.12):
 for x in (-6.8,-4.8,-2.8,0,2.8,4.8,6.8):bolt('Perimeter frame fastener',x,y,.505,'z',.025,.019)

# A real maintenance catwalk: load-bearing outrigger arms, expanded grate,
# capped tubular safety rail, toe board, and an offset maintenance access ladder.
for x in (-7.5,-4.8,-2.4,0,2.4,4.8,7.5):
 beam('Catwalk cantilever support',(x,4.66,-.48),(x,4.66,1.71),.09,.12,galvanized)
 beam('Catwalk diagonal bracket',(x,4.25,-.40),(x,4.65,1.22),.055,.055,galvanized)
for z in (.51,1.76):box('Catwalk perimeter channel',(0,4.73,z),(17.4,.15,.10),galvanized,.012)
for x in (-8.66,8.66):box('Catwalk end channel',(x,4.73,1.135),(.08,.15,1.35),galvanized,.009)
for i in range(109):
 x=-8.61+i*.16;box('Galvanized flat-bar open grating',(x,4.81,1.135),(.034,.09,1.25),galvanized,.004)
for z in (.63,.88,1.13,1.38,1.63):box('Catwalk grating transverse rod',(0,4.80,z),(17.29,.035,.032),galvanized,.004)
box('Catwalk toe board',(0,4.94,1.76),(17.4,.18,.032),galvanized,.008)
for x in (-8.64,-6.48,-4.32,-2.16,0,2.16,4.32,6.48,8.64):
 rod('Safety rail upright',(x,4.80,1.75),(x,5.59,1.75),.033,galvanized)
 box('Safety rail mounting foot',(x,4.84,1.75),(.16,.06,.19),galvanized,.007)
rod('Continuous safety handrail',(-8.66,5.61,1.75),(8.66,5.61,1.75),.038,galvanized)
rod('Continuous mid safety rail',(-8.66,5.22,1.75),(8.66,5.22,1.75),.025,galvanized)
for x in (-8.64,8.64):
 rod('Catwalk return rail',(x,5.61,1.75),(x,5.61,.48),.038,galvanized)
 rod('Catwalk side upright',(x,4.80,.52),(x,5.61,.52),.031,galvanized)
# Slim ladder tucked beside the right supporting column, real rung spacing.
for x in (5.42,6.02):rod('Access ladder stringer',(x,.28,-.84),(x,5.00,-.84),.034,galvanized)
for i in range(16):rod('Anti-slip access ladder rung',(5.42,.43+i*.29,-.84),(6.02,.43+i*.29,-.84),.022,galvanized)
for y in (1.1,2.9,4.5):
 beam('Ladder stand off',(5.42,y,-.84),(5.05,y,-.25),.035,.035,galvanized)

# Service boxes, flex conduits, and actual luminaires aimed up the printed face.
for x in (-5.5,0,5.5):
 beam('Floodlight outrigger',(x,4.67,1.2),(x,4.63,2.0),.045,.045,steel)
 obj=box('Sealed billboard floodlight',(x,4.69,2.04),(.56,.13,.34),steel,.028)
 # Upward tilted housing; underside fins remain visible from camera.
 obj.rotation_euler.x=math.radians(20)
 for dx in (-.19,-.095,0,.095,.19):box('Floodlight heatsink fin',(x+dx,4.64,2.05),(.022,.15,.28),black,.002)
 lens=box('Floodlight textured lens',(x,4.78,2.00),(.49,.018,.26),glass,.008)
box('Electrical service enclosure',(-4.45,1.6,-.56),(.45,.62,.24),galvanized,.024)
rod('Conduit service run',(-4.51,1.92,-.6),(-4.51,4.8,-.6),.022,black)

# CCTV unit attached to the right support: bracket, hood, optical ring, gimbal.
box('CCTV mounting backplate',(4.8,3.15,.153),(.25,.31,.032),galvanized,.012)
for dx in (-.075,.075):
 for dy in (-.10,.10):bolt('CCTV bracket fixing',4.8+dx,3.15+dy,.175,'z',.018,.023)
beam('CCTV stand-off arm',(4.8,3.12,.20),(4.8,3.12,.92),.075,.075,galvanized)
rod('CCTV adjustable pivot',(4.68,3.25,.95),(4.92,3.25,.95),.10,galvanized)
box('CCTV protective housing',(4.8,3.36,1.18),(.40,.30,.62),white,.055)
box('CCTV top weather shield',(4.8,3.535,1.23),(.47,.035,.80),white,.025)
box('CCTV front black inset',(4.8,3.36,1.495),(.31,.215,.025),black,.024)
rod('CCTV optical lens bezel',(4.8,3.36,1.502),(4.8,3.36,1.545),.086,black,32)
rod('CCTV optical lens',(4.8,3.36,1.547),(4.8,3.36,1.554),.061,glass,32)
for dx in (-.115,.115):rod('CCTV infrared array',(4.8+dx,3.36,1.514),(4.8+dx,3.36,1.52),.023,glass,16)

# Broad studio sources produce soft grounded shadows and strip highlights.
lights=[]
def area(name,loc,target,power,size,color):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
 obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location=p(loc);obj.rotation_euler=(p(target)-obj.location).to_track_quat('-Z','Y').to_euler();lights.append(obj);return obj
area('Key giant softbox',(-9,19,12),(0,6,0),6400,10,(1,.91,.79))
area('Camera-side silver reflector',(14,12,10),(0,7,0),4300,8,(.83,.91,1))
area('High rear rim',(-3,18,-9),(0,8,-.5),8000,7,(1,.98,.89))
area('Low tall strip',(17,8,-3),(3,7,0),2600,5,(.85,.93,1))

# Exactly equivalent to Three PerspectiveCamera(42,4/3) at [24,16,28].
bpy.ops.object.camera_add(location=p((24,16,28)));cam=bpy.context.object;cam.name='Matched Three studio camera';cam.rotation_euler=(p((0,6.7,0))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='PERSP';cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=24;cam.data.lens=24/(2*math.tan(math.radians(42)/2));cam.data.clip_start=.1;cam.data.clip_end=300;cam.data.dof.use_dof=False;scene.camera=cam
bpy.context.view_layer.update()
projection={}
for name,coord in [('topLeft',(-8,13,.42)),('topRight',(8,13,.42)),('bottomRight',(8,5,.42)),('bottomLeft',(-8,5,.42))]:
 q=world_to_camera_view(scene,cam,p(coord));projection[name]={'x':q.x,'y':1-q.y}
meta={'camera':{'position':[24,16,28],'target':[0,6.7,0],'verticalFov':42,'aspect':4/3},'face':{'width':16,'height':8,'center':[0,9,.42]},'corners':projection,'render':{'width':1200,'height':900},'note':'Pixel-origin top-left; same exact camera for day and night. Catwalk front safety rail can overlap the lowest portion of the face from this perspective.'}
(ROOT/'source-assets'/'billboard-projection.json').write_text(json.dumps(meta,indent=2))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'source-assets' / 'studio-scene.blend'))
print('STUDIO_MODEL_READY', json.dumps(meta), flush=True)
scene.render.filepath=str(OUT/('billboard-draft.jpg' if DRAFT else 'billboard-day.jpg'))
bpy.ops.render.render(write_still=True)
print('DAY_RENDER_READY',scene.render.filepath,flush=True)
if DO_NIGHT and not DRAFT:
 scene.cycles.sample_clamp_direct=2;scene.cycles.sample_clamp_indirect=.3;scene.cycles.caustics_reflective=False;scene.cycles.caustics_refractive=False
 floor_bs=floor.node_tree.nodes.get('Principled BSDF');floor_bs.inputs['Specular IOR Level'].default_value=0;floor_bs.inputs['Roughness'].default_value=1
 for link in list(floor.node_tree.links):
  if link.to_node==floor_bs and link.to_socket.name=='Normal':floor.node_tree.links.remove(link)
 background.inputs['Color'].default_value=(.075,.115,.19,1);background.inputs['Strength'].default_value=.12
 for i,light in enumerate(lights):
  light.data.energy=[180,350,850,450][i];light.data.color=(.55,.69,1)
 bs.inputs['Emission Strength'].default_value=1.25
 floor.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.13,.16,.20,1)
 for x in (-5.5,0,5.5):
  area('Warm face wash '+str(x),(x,4.95,2.15),(x,9,.4),75,1.0,(1,.88,.69))
 scene.view_settings.exposure=.2
 scene.render.filepath=str(OUT/'billboard-night.jpg')
 bpy.ops.render.render(write_still=True)
 print('NIGHT_RENDER_READY',scene.render.filepath,flush=True)

# Foreground is the same day-lit geometry, rendered against alpha to restore
# physical rail occlusion over a perspective-mapped HTML image or video.
if not DRAFT:
 bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'source-assets' / 'studio-scene.blend'))
 scene=bpy.context.scene
 keep=('Catwalk','Galvanized flat-bar open grating','Safety rail','Continuous safety','Continuous mid','Floodlight','Sealed billboard floodlight')
 for obj in scene.objects:
  if obj.type in ('MESH','CURVE'):obj.visible_camera=obj.name.startswith(keep)
 scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
 scene.render.filepath=str(OUT/'billboard-foreground.png')
 bpy.ops.render.render(write_still=True)
 print('FOREGROUND_RENDER_READY',scene.render.filepath,flush=True)
