"""Render the original day-lit catwalk and front hardware as a video occlusion layer."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'source-assets' / 'studio-scene.blend'))
scene=bpy.context.scene
keep=('Catwalk','Galvanized flat-bar open grating','Safety rail','Continuous safety','Continuous mid','Floodlight','Sealed billboard floodlight')
count=0
for obj in scene.objects:
 if obj.type in ('MESH','CURVE'):
  obj.visible_camera=obj.name.startswith(keep)
  if obj.visible_camera:count+=1
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.color_depth='8'
scene.render.resolution_x=1200;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.render.filepath=str(ROOT/'public/studio/billboard-foreground.png')
print('Foreground visible meshes',count,flush=True)
bpy.ops.render.render(write_still=True)
