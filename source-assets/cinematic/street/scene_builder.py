"""Base street geometry, materials and camera for render_street.py.
The wrapper retimes the authored car path and adds native-frame atmosphere.
"""
import bpy, math, os, sys, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3]
SRC=Path(__file__).resolve().parent
OUT=ROOT/'public/cinematic/media';OUT.mkdir(parents=True,exist_ok=True)
FRAMES=Path('/tmp/cinematic-street-detailed-frames');FRAMES.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.cycles.max_bounces=5;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=3;scene.cycles.sample_clamp_direct=4;scene.cycles.sample_clamp_indirect=.7
scene.cycles.caustics_reflective=False;scene.cycles.caustics_refractive=False
scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.fps=4;scene.frame_start=1;scene.frame_end=24
scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=.08
scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [x.identifier for x in bpy.types.ColorManagedViewSettings.bl_rna.properties['look'].enum_items] else 'None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
world=bpy.data.worlds.new('Warm twilight sky');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.53,.66,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55
env=world.node_tree.nodes.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(str(ROOT/'public/visuals/full/47-juhu-tara-road.webp'));env.image.pack();world.node_tree.links.new(env.outputs['Color'],world.node_tree.nodes['Background'].inputs[0])

def mat(name,color,metal=0,rough=.5):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough;return m
asphalt=mat('Shadow receiver physical road',(.18,.17,.15),0,.94)
bpy.ops.mesh.primitive_plane_add(size=220,location=(0,20,0));ground=bpy.context.object;ground.name='Street ground and contact shadow receiver';ground.data.materials.append(asphalt);ground.is_shadow_catcher=True
# Low warm directional light follows the sunset at camera-left in the supplied plate.
def area(name,loc,power,size,color,target=(0,0,0)):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
area('Sunset softbox',(-13,-8,7),2400,7,(1,.63,.3),(2,0,0));area('Cloud reflection',(-1,12,13),1500,14,(.52,.66,1),(0,0,0));area('Golden buildings right reflection',(13,8,8),1200,9,(1,.78,.49),(0,0,1))
# A licensed detailed vehicle with authored PBR materials replaces the old demo mesh.
sys.path.insert(0,str(SRC))
from licensed_car import create_car
root=create_car()
root.location=(-.4,2.0,.015);root.keyframe_insert('location',frame=1)
root.location=(-.4,18.0,.015);root.keyframe_insert('location',frame=24)
for act in bpy.data.actions:
 for fc in act.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
# Locked camera, principal point chosen to match the road's off-centre vanishing point.
bpy.ops.object.camera_add(location=(0,-16,2.0));cam=bpy.context.object;cam.name='Juhu human-height locked camera';cam.rotation_euler=(Vector((0,40,3.4))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=43;cam.data.sensor_width=36;cam.data.shift_x=.20;cam.data.clip_end=250;scene.camera=cam
# Camera-matched advertising mesh replaces the generic artwork while preserving the
# photographic steel surround. UVs use a projective fit, not a flat pasted rectangle.
bpy.context.view_layer.update()
import numpy as np
screen=[(976,282),(1449,117),(1449,640),(976,582)]
uvcorners=[(0,1),(1,1),(1,0),(0,0)]
a=[];b=[]
for (u,v),(x,y) in zip(uvcorners,screen):
 a.extend([[u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]]);b.extend([x,y])
h=np.linalg.solve(np.array(a),np.array(b));H=np.array([*h,1]).reshape(3,3)
frame=cam.data.view_frame(scene=scene);left=min(p.x for p in frame);right=max(p.x for p in frame);bottom=min(p.y for p in frame);top=max(p.y for p in frame);depth=frame[0].z
verts=[];uv=[];faces=[];segments=32
for j in range(segments+1):
 for i in range(segments+1):
  u=i/segments;v=j/segments;q=H@np.array([u,v,1]);px,py=q[0]/q[2],q[1]/q[2]
  ray=cam.matrix_world.to_3x3()@Vector((left+(right-left)*px/1600,bottom+(top-bottom)*(1-py/900),depth))
  point=cam.location+ray*((12-cam.location.y)/ray.y);verts.append(tuple(point));uv.append((u,v))
for j in range(segments):
 for i in range(segments):
  v=j*(segments+1)+i;faces.append((v,v+1,v+segments+2,v+segments+1))
mesh=bpy.data.meshes.new('Projective campaign front mesh');mesh.from_pydata(verts,[],faces);mesh.update()
board=bpy.data.objects.new('AD MEDIA illuminated street display',mesh);bpy.context.collection.objects.link(board);board.visible_shadow=False
uvlayer=mesh.uv_layers.new(name='Projective campaign UV')
for poly in mesh.polygons:
 for li in poly.loop_indices:uvlayer.data[li].uv=uv[mesh.loops[li].vertex_index]
art=bpy.data.images.load(str(SRC.parent/'ad-media-campaign.png'));art.pack()
bm=bpy.data.materials.new('AD MEDIA campaign luminous printed face');bm.use_nodes=True;nodes=bm.node_tree.nodes;nodes.clear();tex=nodes.new('ShaderNodeTexImage');tex.image=art;em=nodes.new('ShaderNodeEmission');em.inputs['Strength'].default_value=.72;out=nodes.new('ShaderNodeOutputMaterial');bm.node_tree.links.new(tex.outputs['Color'],em.inputs['Color']);bm.node_tree.links.new(em.outputs[0],out.inputs['Surface']);board.data.materials.append(bm)
# Static photographic architecture is a set-extension; transport is rendered geometry.
plate=bpy.data.images.load(str(ROOT/'public/visuals/full/47-juhu-tara-road.webp'));plate.pack()
scene.use_nodes=True;n=scene.node_tree.nodes;n.clear();r=n.new('CompositorNodeRLayers');im=n.new('CompositorNodeImage');im.image=plate;s=n.new('CompositorNodeScale');s.space='RENDER_SIZE';s.frame_method='STRETCH';scene.node_tree.links.new(im.outputs['Image'],s.inputs['Image']);over=n.new('CompositorNodeAlphaOver');over.inputs[0].default_value=1;scene.node_tree.links.new(s.outputs['Image'],over.inputs[1]);scene.node_tree.links.new(r.outputs['Image'],over.inputs[2]);comp=n.new('CompositorNodeComposite');scene.node_tree.links.new(over.outputs['Image'],comp.inputs['Image'])
