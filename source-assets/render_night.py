"""Restrained night variant of the saved studio scene, preserving exact camera."""
import bpy
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'source-assets' / 'studio-scene.blend'))
s=bpy.context.scene
s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.sample_clamp_direct=2;s.cycles.sample_clamp_indirect=.3;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'source-assets' / 'studio-scene.blend'))
bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.075,.115,.19,1);bg.inputs['Strength'].default_value=.12
for name,power in [('Key giant softbox',180),('Camera-side silver reflector',350),('High rear rim',850),('Low tall strip',450)]:
 light=bpy.data.objects[name];light.data.energy=power;light.data.color=(.55,.69,1)
bs=bpy.data.materials['ASTER campaign printed tension face'].node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Strength'].default_value=1.25
floor=bpy.data.materials['Warm mineral studio floor'].node_tree.nodes.get('Principled BSDF');floor.inputs['Base Color'].default_value=(.13,.16,.20,1);floor.inputs['Specular IOR Level'].default_value=0;floor.inputs['Roughness'].default_value=1
for link in list(bpy.data.materials['Warm mineral studio floor'].node_tree.links):
 if link.to_node==floor and link.to_socket.name=='Normal':bpy.data.materials['Warm mineral studio floor'].node_tree.links.remove(link)
for x in (-5.5,0,5.5):
 d=bpy.data.lights.new('Warm subtle face wash','AREA');d.energy=75;d.shape='DISK';d.size=1;d.color=(1,.88,.69)
 o=bpy.data.objects.new('Warm subtle face wash',d);bpy.context.collection.objects.link(o);o.location=(x,-2.15,4.95);o.rotation_euler=(Vector((x,-.4,9))-o.location).to_track_quat('-Z','Y').to_euler()
s.view_settings.exposure=.2
s.render.filepath=str(ROOT/'public/studio/billboard-night.jpg')
bpy.ops.render.render(write_still=True)
