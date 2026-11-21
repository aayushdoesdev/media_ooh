"""Physically scaled coastal surface, streetscape and distant city detail."""
import bpy,math,random
from mathutils import Vector

def upgrade(scene,box,rod,material):
 rng=random.Random(209)
 # Replace the finite pink backdrop and floating city crop with a true sky/horizon.
 for o in list(scene.objects):
  if o.name.startswith(('Distant photographed','Distant architectural','Physical moving tidal','Promenade paving joint','Raised curb')) or o.name=='Promenade':bpy.data.objects.remove(o,do_unlink=True)
 w=scene.world.node_tree;n=w.nodes;l=w.links;out=n.get('World Output');old=n.get('Background')
 sky=n.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=.22;sky.sun_rotation=-2.7;sky.altitude=20;sky.air_density=1.0;sky.dust_density=.9;sky.ozone_density=1.0
 view=n.new('ShaderNodeBackground');view.inputs['Strength'].default_value=.22;l.new(sky.outputs[0],view.inputs[0]);rays=n.new('ShaderNodeLightPath');mx=n.new('ShaderNodeMath');mx.operation='MAXIMUM';l.new(rays.outputs['Is Camera Ray'],mx.inputs[0]);l.new(rays.outputs['Is Glossy Ray'],mx.inputs[1]);mix=n.new('ShaderNodeMixShader');l.new(mx.outputs[0],mix.inputs[0]);l.new(old.outputs[0],mix.inputs[1]);l.new(view.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs['Surface'])
 scene.camera.data.clip_end=4000
 def surface(name,lo,hi,scale,rough=.8,bump=.008):
  m=material(name,lo,rough);n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF');tc=n.new('ShaderNodeTexCoord');no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=3;no.inputs['Roughness'].default_value=.73;l.new(tc.outputs['Object'],no.inputs[0]);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.18;r.color_ramp.elements[0].color=(*lo,1);r.color_ramp.elements[1].position=.82;r.color_ramp.elements[1].color=(*hi,1);l.new(no.outputs['Fac'],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color']);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.45;bu.inputs['Distance'].default_value=bump;l.new(no.outputs['Fac'],bu.inputs['Height']);l.new(bu.outputs[0],p.inputs['Normal']);return m
 # Dark aggregate has metre-correct detail, with separate coarse wear and fine grains.
 asphalt=surface('V9 weathered charcoal aggregate',(.024,.031,.035),(.079,.088,.091),24,.88,.009)
 n=asphalt.node_tree.nodes;l=asphalt.node_tree.links;p=n.get('Principled BSDF');tc=next(x for x in n if x.type=='TEX_COORD');coarse=n.new('ShaderNodeTexNoise');coarse.inputs['Scale'].default_value=.21;coarse.inputs['Detail'].default_value=4;l.new(tc.outputs['Object'],coarse.inputs[0]);rm=n.new('ShaderNodeMapRange');rm.inputs['To Min'].default_value=.68;rm.inputs['To Max'].default_value=.96;l.new(coarse.outputs['Fac'],rm.inputs[0]);l.new(rm.outputs['Result'],p.inputs['Roughness'])
 # Large and mid-scale aggregate colour variation survives final-image denoising.
 oldColor=p.inputs['Base Color'].links[0].from_socket;cr=n.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.52,.56,.57,1);cr.color_ramp.elements[1].color=(1.18,1.15,1.1,1);l.new(coarse.outputs['Fac'],cr.inputs[0]);mult=n.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;l.new(oldColor,mult.inputs[1]);l.new(cr.outputs[0],mult.inputs[2]);l.new(mult.outputs[0],p.inputs['Base Color'])
 scene.objects['Full coastal road'].data.materials[0].use_fake_user=True
 scene.objects['Full coastal road'].data.materials.clear();scene.objects['Full coastal road'].data.materials.append(asphalt)
 grout=surface('Paving recessed charcoal joints',(.055,.06,.059),(.11,.115,.11),9,.95,.01)
 box('Recessed promenade bed',(-3,3,-.07),(150,14,.12),grout)
 tiles=[]
 for j in range(8):
  k=.86+j*.035;tiles.append(surface('Natural basalt paving '+str(j),(.135*k,.15*k,.149*k),(.27*k,.279*k,.258*k),14,.9,.006))
 verts=[];faces=[];indices=[]
 for ix in range(-62,75):
  for iy in range(18):
   x=ix*.75;y=-4.25+iy*.75;z=.006+rng.uniform(-.001,.001);a=len(verts);g=.009;verts.extend([(x+g,y+g,z),(x+.75-g,y+g,z),(x+.75-g,y+.75-g,z),(x+g,y+.75-g,z)]);faces.append((a,a+1,a+2,a+3));indices.append(rng.randrange(len(tiles)))
 me=bpy.data.meshes.new('Individual stone pavers with real recessed joints');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Basalt promenade paving',me);bpy.context.collection.objects.link(o)
 for m in tiles:me.materials.append(m)
 for p,i in zip(me.polygons,indices):p.material_index=i
 curb=surface('Salt and rain weathered concrete curb',(.21,.215,.205),(.48,.475,.426),11,.9,.012)
 curbDark=surface('Stained lower curb and gutter',(.046,.055,.051),(.145,.156,.137),7,.96,.008)
 for x in [i*.9 for i in range(-62,77)]:box('Jointed concrete kerb',(x,-4.48,.025),(.884,.35,.17),curb,.012)
 box('Continuous damp gutter',(-3,-4.72,-.003),(150,.2,.008),curbDark)
 # Drain frames, slotted grates and road service covers are real manufactured geometry.
 iron=surface('Weathered cast iron',(.022,.03,.03),(.095,.105,.102),18,.66,.005)
 for x in [-20,-7,8,24]:
  box('Stormwater inlet recess',(x,-4.9,.003),(.79,.42,.012),curbDark)
  for y in [-5.105,-4.695]:box('Drain frame',(x,y,.018),(.83,.025,.026),iron,.006)
  for dx in [-.405,.405]:box('Drain side frame',(x+dx,-4.9,.018),(.025,.43,.026),iron,.006)
  for k in range(10):box('Drain grate slot',(x-.35+k*.078,-4.9,.014),(.026,.39,.025),iron,.004)
 for x,y,r in [(-5.3,-9.0,.44),(18.2,-8.1,.37)]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r+.045,depth=.014,location=(x,y,-.001));o=bpy.context.object;o.name='Circular utility cover frame';o.data.materials.append(iron)
  for k in range(-5,6):
   off=k*r/6;half=math.sqrt(max(0,r*r-off*off))*.9;rod('Cast cover diagonal ribs',(x-half,y+off,.010),(x+half,y+off,.010),.007,iron)
  for a in range(8):
   ang=a*math.tau/8;bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.016,depth=.01,location=(x+math.cos(ang)*r*.88,y+math.sin(ang)*r*.88,.012));bpy.context.object.data.materials.append(iron)
 tar=surface('Aged road repair tar',(.023,.028,.028),(.041,.046,.043),15,.7,.004)
 for x0,y0,length in [(-15,-7,9),(-3,-12,6),(17,-7.5,7)]:
  pts=[(x0+j*length/12,y0+math.sin(j*1.4)*.11+rng.uniform(-.09,.09),-.001)for j in range(13)]
  for a,b in zip(pts,pts[1:]):
   if rng.random()>.23:rod('Sealed asphalt repair joint',a,b,rng.uniform(.008,.014),tar)
 # Low-contrast asphalt patch; naturally uneven perimeter avoids a pasted rectangle.
 patch=surface('Older compacted asphalt patch',(.029,.035,.036),(.06,.066,.063),29,.83,.006)
 me=bpy.data.meshes.new('Repair patch polygon');me.from_pydata([(-13,-10.5,-.001),(-8.5,-10.4,-.001),(-8.3,-8.8,-.001),(-9,-8.65,-.001),(-13.1,-8.9,-.001)],[],[(0,1,2,3,4)]);me.materials.append(patch);ob=bpy.data.objects.new('Subtle road utility repair',me);bpy.context.collection.objects.link(ob)
 # Edge wear in the existing painted lane dashes.
 paint=surface('Faded mineral road paint',(.24,.25,.22),(.71,.72,.64),48,.87,.003)
 for o in scene.objects:
  if o.name.startswith('Road broken line'):o.data.materials.clear();o.data.materials.append(paint)
 # Erode lane edges instead of rendering immaculate white rectangles.
 n=paint.node_tree.nodes;l=paint.node_tree.links;p=n.get('Principled BSDF');tc=next(x for x in n if x.type=='TEX_COORD');sep=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Object'],sep.inputs[0]);ab=n.new('ShaderNodeMath');ab.operation='ABSOLUTE';l.new(sep.outputs['Y'],ab.inputs[0]);fade=n.new('ShaderNodeMapRange');fade.clamp=True;fade.inputs['From Min'].default_value=.045;fade.inputs['From Max'].default_value=.073;fade.inputs['To Min'].default_value=1;fade.inputs['To Max'].default_value=0;l.new(ab.outputs[0],fade.inputs[0]);l.new(fade.outputs[0],p.inputs['Alpha'])
 # Bring the waterfront to a plausible promenade width.
 for o in scene.objects:
  if o.name.startswith('Seawall'):o.location.y-=8
 sea=material('Wind rippled coastal water',(.024,.061,.073),.2,.18);n=sea.node_tree.nodes;l=sea.node_tree.links;p=n.get('Principled BSDF');p.inputs['IOR'].default_value=1.333;tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeVectorMath');mp.operation='MULTIPLY';mp.inputs[1].default_value=(.45,1.8,1);l.new(tc.outputs['Object'],mp.inputs[0]);no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.7;no.inputs['Detail'].default_value=3;l.new(mp.outputs[0],no.inputs[0]);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.55;bu.inputs['Distance'].default_value=.095;l.new(no.outputs['Fac'],bu.inputs['Height']);l.new(bu.outputs[0],p.inputs['Normal']);box('Sea extends to physical horizon',(-500,1510,-.39),(7000,3000,.2),sea)
 # A distant actual land strip anchors the urban skyline; every building reaches ground.
 haze=(.34,.40,.425)
 land=material('Distant coastal land in humid haze',(.28,.35,.35),.95);box('Far shore',(-340,1215,2.2),(2720,731,4.4),land)
 facadeM=[material('Hazy concrete facade '+str(i),(.29+i*.018,.33+i*.017,.34+i*.017),.86)for i in range(5)]
 glass=material('Distant cool glazed window bays',(.19,.25,.285),.53,.14);ledges=material('Distant shaded balcony slabs',(.255,.3,.322),.9)
 windowV=[];windowF=[]
 for k in range(27):
  x=(-620+k*30+rng.uniform(-10,10))*1.7;y=(560+rng.uniform(0,170))*1.7;w=rng.uniform(16,28);d=rng.uniform(17,27);h=rng.randrange(11,25)*3.3
  if k%6==0:h*=1.2
  mat=facadeM[k%5];box('Coastal residential tower',(x,y,h/2+4.5),(w,d,h),mat,.18);box('Tower service rooftop',(x+w*.12,y, h+6.1),(w*.39,d*.55,3.4),ledges,.1)
  floors=int(h/3.3)
  for f in range(1,floors):
   z=f*3.3+4.6
   if f%3==0:box('Shaded continuous balcony',(x,y-d/2-.4,z),(w+1,.85,.24),ledges)
   for c in range(5):
    xx=x-w*.39+c*w*.195;a=len(windowV);ww=w*.105;windowV.extend([(xx,y-d/2-.021,z),(xx+ww,y-d/2-.021,z),(xx+ww,y-d/2-.021,z+1.9),(xx,y-d/2-.021,z+1.9)]);windowF.append((a,a+1,a+2,a+3))
  # A few stepped bases make the shoreline read as neighbourhoods, not a row of boxes.
  if k%3==0:box('Low-rise podium',(x-w*.25,y-8,10.1),(w*1.5,d*1.2,11),mat,.15)
 me=bpy.data.meshes.new('Thousands of distant real window openings');me.from_pydata(windowV,[],windowF);me.materials.append(glass);ob=bpy.data.objects.new('Detailed window bays across skyline',me);bpy.context.collection.objects.link(ob)
 # Air light lifts distant architecture and compresses contrast, with distinct depth layers.
 def fogMaterial(mat,amount):
  n=mat.node_tree.nodes;l=mat.node_tree.links;out=n.get('Material Output');bs=n.get('Principled BSDF');em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(.36,.43,.45,1);em.inputs[1].default_value=.78;mx=n.new('ShaderNodeMixShader');mx.inputs[0].default_value=amount;l.new(bs.outputs[0],mx.inputs[1]);l.new(em.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],out.inputs[0])
 for i,m in enumerate(facadeM):fogMaterial(m,.55+i*.065)
 fogMaterial(glass,.72);fogMaterial(ledges,.64);fogMaterial(land,.60)
 treeMat=material('Distant humid coastal treeline',(.13,.23,.19),.94);fogMaterial(treeMat,.58)
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);tree=bpy.context.object;tree.name='Distant coastal canopy';tree.data.materials.append(treeMat)
 for poly in tree.data.polygons:poly.use_smooth=True
 for i in range(83):
  o=tree if i==0 else tree.copy()
  if i:bpy.context.collection.objects.link(o)
  o.location=(-1220+i*24+rng.uniform(-8,8),877+rng.uniform(-8,42),rng.uniform(7,11));o.scale=(rng.uniform(12,20),rng.uniform(7,12),rng.uniform(5,8))
 # Ringed, weathered bark gives the existing tapered palm trunks a tactile surface.
 bark=surface('Natural weathered coconut bark',(.072,.055,.035),(.27,.23,.16),18,.97,.02)
 n=bark.node_tree.nodes;l=bark.node_tree.links;bs=n.get('Principled BSDF');tc=next(x for x in n if x.type=='TEX_COORD');wave=n.new('ShaderNodeTexWave');wave.wave_type='BANDS';wave.bands_direction='Z';wave.inputs['Scale'].default_value=6;wave.inputs['Distortion'].default_value=2.5;wave.inputs['Detail'].default_value=3;l.new(tc.outputs['Object'],wave.inputs[0]);bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.48;bu.inputs['Distance'].default_value=.025;l.new(wave.outputs[0],bu.inputs['Height']);l.new(bu.outputs[0],bs.inputs['Normal'])
 for o in scene.objects:
  if o.type=='MESH':
   for slot in o.material_slots:
    if slot.material and slot.material.name in ['Weathered bark','Trunk rings']:slot.material=bark
 # Practical objects reinforce scale without filling the ad's sightline.
 dark=material('Powder coated streetscape metal',(.034,.044,.045),.56,.45);wood=surface('Sun weathered teak bench slats',(.10,.063,.034),(.23,.16,.094),5,.76,.006)
 for x,y in [(-10.8,5.4),(21,5.4)]:
  for dx in [-.75,.75]:
   box('Bench leg',(x+dx,y,.29),(.055,.48,.56),dark,.01);box('Bench foot',(x+dx,y,.035),(.13,.59,.055),dark,.01)
  for j in range(4):box('Timber seat slat',(x,y-.21+j*.14,.61),(1.95,.115,.06),wood,.018)
  for j in range(3):box('Timber back slat',(x,y-.28,.85+j*.145),(1.95,.065,.105),wood,.014)
  for dx in [-.82,.82]:rod('Bench back support',(x+dx,y-.27,.51),(x+dx,y-.27,1.17),.025,dark)
 for x in [-23,25]:
  rod('Coastal lamp column',(x,4.2,.08),(x,4.2,7.4),.065,dark);rod('Lamp outreach',(x,4.2,7.4),(x,2.5,7.65),.045,dark);box('Flat street luminaire',(x,2.35,7.61),(.29,.7,.11),dark,.045)
  for a in range(4):
   ang=a*math.pi/2;box('Column base bolt',(x+math.cos(ang)*.13,4.2+math.sin(ang)*.13,.035),(.045,.045,.06),iron,.004)
 # Tree pits and restrained leaf litter break up the pavement grid at believable locations.
 soil=surface('Earth within tree pits',(.028,.024,.018),(.09,.078,.047),22,.98,.018)
 for x,y in [(-17,5),(-29,7),(24,10),(39,12)]:
  box('Tree planting pit',(x,y,.016),(1.5,1.5,.035),soil)
  for dx in [-.78,.78]:box('Tree pit edge',(x+dx,y,.05),(.06,1.6,.09),curb,.012)
  for dy in [-.78,.78]:box('Tree pit edge',(x,y+dy,.05),(1.6,.06,.09),curb,.012)
 leaf=material('Dry coastal leaf litter',(.12,.085,.036),.9);v=[];f=[]
 for i in range(80):
  x=rng.uniform(-27,34);y=-4.2+rng.random()*.35;sz=rng.uniform(.035,.085);a=len(v);v.extend([(x-sz,y,.017),(x,y-sz*.4,.012),(x+sz,y,.019),(x,y+sz*.5,.016)]);f.append((a,a+1,a+2,a+3))
 me=bpy.data.meshes.new('Scattered real leaves at kerb');me.from_pydata(v,[],f);me.materials.append(leaf);ob=bpy.data.objects.new('Restrained coastal leaf scatter',me);bpy.context.collection.objects.link(ob)
 scene.cycles.samples=32
