"""Load licensed Khronos CarConcept traffic model; local forward axis is +Y."""
import bpy, math
from pathlib import Path

def create_car():
 source=Path(__file__).resolve().parents[1]/'assets/CarConcept.glb'
 before=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(source))
 imported=set(bpy.data.objects)-before
 root=bpy.data.objects.new('Animated licensed CarConcept vehicle',None)
 bpy.context.collection.objects.link(root)
 align=bpy.data.objects.new('CarConcept axis and ground alignment',None)
 bpy.context.collection.objects.link(align)
 align.parent=root
 # Khronos sample imports front -Y, Z up; tyre bounds start at Z=-0.1593m.
 align.rotation_euler.z=math.pi
 align.location.z=.1593
 for obj in imported:
  if obj.parent not in imported:
   obj.parent=align
 # Graphite makes the traffic vehicle sit naturally in the warm street palette.
 # Preserve physically authored glass, trim, rubber, normals and clearcoat.
 for mat in bpy.data.materials:
  if mat.name.startswith('Paint') and mat.use_nodes:
   for node in mat.node_tree.nodes:
    if node.type=='BSDF_PRINCIPLED':
     node.inputs['Base Color'].default_value=(.095,.10,.10,1)
 root['attribution']='CarConcept ©2024 Darmstadt Graphics Group GmbH; model/textures Eric Chadwick; CC-BY-4.0. Adapted orientation and paint tint.'
 root['source']='https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept'
 return root
