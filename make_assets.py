import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(n,c,metal=0,rough=.5):
 m=bpy.data.materials.new(n); m.diffuse_color=(*c,1); m.use_nodes=True; p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
def cube(n,loc,scale,m,bev=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object;o.name=n;o.dimensions=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bev: mod=o.modifiers.new('Rounded panels','BEVEL');mod.width=bev;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
body=mat('Pearl silver',(.59,.66,.67),.65,.25); glass=mat('Smoked glass',(.035,.09,.11),.4,.18);rubber=mat('Rubber',(.016,.022,.025));chrome=mat('Alloy',(.38,.42,.44),.9,.2);lamp=mat('LED',(.95,.96,.82));red=mat('Rear lamps',(.6,.015,.012))
cube('Sedan body',(0,0,.72),(1.84,4.45,.63),body,.18);cube('Cabin',(0,-.05,1.24),(1.58,2.15,.7),glass,.19);cube('Roof',(0,.03,1.62),(1.44,1.42,.08),body,.06)
for x in [-.9,.9]:
 for y in [-1.4,1.4]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.37,depth=.24,location=(x,y,.42),rotation=(0,math.pi/2,0));bpy.context.object.data.materials.append(rubber)
  bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.23,depth=.255,location=(x,y,.42),rotation=(0,math.pi/2,0));bpy.context.object.data.materials.append(chrome)
for x in [-.62,.62]:
 cube('Headlight',(x,-2.22,.82),(.46,.04,.13),lamp,.03);cube('Tail light',(x,2.22,.85),(.48,.04,.13),red,.02)
cube('Grille',(0,-2.24,.56),(.85,.035,.18),glass,.02)
bpy.ops.export_scene.gltf(filepath='/workspace/sites/palm-beach-ooh/dist/assets/sedan.glb',export_format='GLB')
print('CAR_EXPORTED')
