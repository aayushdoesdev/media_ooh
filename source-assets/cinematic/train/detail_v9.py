"""Physical train windows, railway materials and station details for the v9 shot."""
import bpy, math, random
from mathutils import Vector, Matrix

def P(v): return Vector((v[0],-v[2],v[1]))

def surf(name,color,metal=0,rough=.6,bump=.001):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 tc=n.new('ShaderNodeTexCoord');no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=1.6;no.inputs['Detail'].default_value=4;l.new(tc.outputs['Object'],no.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=tuple(x*.68 for x in color)+(1,);ramp.color_ramp.elements[1].color=(*color,1);l.new(no.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
 fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=95;fine.inputs['Detail'].default_value=2;l.new(tc.outputs['Object'],fine.inputs['Vector'])
 bn=n.new('ShaderNodeBump');bn.inputs['Strength'].default_value=.2;bn.inputs['Distance'].default_value=bump;l.new(fine.outputs['Fac'],bn.inputs['Height']);l.new(bn.outputs[0],bs.inputs['Normal'])
 return m

def paint(name,color):
 m=surf(name,color,0,.34,.00035);n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Coat Weight'].default_value=.24;bs.inputs['Coat Roughness'].default_value=.22
 base=bs.inputs['Base Color'].links[0].from_socket;l.remove(bs.inputs['Base Color'].links[0]);tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Object'],sep.inputs[0])
 fall=n.new('ShaderNodeMapRange');fall.inputs['From Min'].default_value=1.08;fall.inputs['From Max'].default_value=2.6;fall.inputs['To Min'].default_value=.34;fall.inputs['To Max'].default_value=.035;fall.clamp=True;l.new(sep.outputs['Z'],fall.inputs['Value'])
 scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(3,8,.18);l.new(tc.outputs['Object'],scale.inputs[0]);streak=n.new('ShaderNodeTexNoise');streak.inputs['Scale'].default_value=1;streak.inputs['Detail'].default_value=3;l.new(scale.outputs[0],streak.inputs['Vector'])
 mult=n.new('ShaderNodeMath');mult.operation='MULTIPLY';l.new(fall.outputs[0],mult.inputs[0]);l.new(streak.outputs['Fac'],mult.inputs[1])
 mix=n.new('ShaderNodeMixRGB');mix.blend_type='MIX';l.new(mult.outputs[0],mix.inputs[0]);l.new(base,mix.inputs[1]);mix.inputs[2].default_value=(.09,.075,.055,1);l.new(mix.outputs[0],bs.inputs['Base Color'])
 rand=n.new('ShaderNodeObjectInfo');mr=n.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.30;mr.inputs['To Max'].default_value=.43;l.new(rand.outputs['Random'],mr.inputs['Value']);l.new(mr.outputs[0],bs.inputs['Roughness'])
 return m

def ballast_surface(m):
 n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');tc=n.new('ShaderNodeTexCoord');v=n.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=29;l.new(tc.outputs['Object'],v.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.025;ramp.color_ramp.elements[0].color=(.018,.017,.015,1);ramp.color_ramp.elements[1].position=.10;ramp.color_ramp.elements[1].color=(.115,.106,.091,1);l.new(v.outputs['Distance'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.48;bump.inputs['Distance'].default_value=.024;l.new(v.outputs['Distance'],bump.inputs['Height']);l.new(bump.outputs[0],bs.inputs['Normal']);bs.inputs['Roughness'].default_value=.97
 return m

M={}
def configure_materials(D,mats):
 colors={
  'e8e4d9':paint('Aged warm ivory enamel',(.62,.59,.51)),
  '80567d':paint('Weathered purple railway enamel',(.255,.065,.172)),
  'f5f0e4':surf('Weathered corrugated canopy',(.105,.125,.117),.45,.67),
  'c7c6bc':surf('Aged concrete platform base',(.115,.107,.09),0,.96,.002),
  'e5e0d2':surf('Concrete coping with embedded grit',(.18,.165,.13),0,.88,.003),
  '5b6668':surf('Blackened fabricated steel',(.038,.05,.054),.78,.4,.0005),
  'aeb5af':surf('Oxidized brushed aluminium',(.21,.24,.24),.84,.31,.0003),
  '858a86':surf('Rail steel',(.12,.13,.13),.92,.22,.0002),
  'a9aaa2':surf('Granular railbed',(.057,.053,.047),0,1,.006),
  'c1beb2':surf('Oil-stained concrete sleepers',(.12,.115,.098),0,.97,.0025),
  '283638':surf('Underframe oily steel',(.016,.023,.024),.48,.56,.0005),
  '303737':surf('Dark forged wheel steel',(.035,.044,.046),.87,.4,.0005),
  'e4bd49':surf('Faded safety yellow paint',(.43,.29,.045),0,.84,.001),
  'c9ac65':surf('Worn tactile strip',(.42,.275,.05),0,.83,.001),
 }
 ballast_surface(colors['a9aaa2'])
 for k,v in D['materials'].items():
  if v['color'] in colors:mats[k]=colors[v['color']]
  if v['color']=='294748':
   m=surf('Door glazing reflections',(.013,.037,.039),.35,.13,0);bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Coat Weight'].default_value=.55;bs.inputs['Coat Roughness'].default_value=.09;mats[k]=m
 for key,mat in [('v9platform',surf('Dense worn platform topping',(.155,.143,.117),0,.92,.0017)),('v9grout',surf('Fine expansion joint grout',(.07,.064,.051),0,.94,.0004)),('v9railhead',surf('Polished running rail crown',(.18,.205,.22),.96,.18,.00015)),('v9railweb',surf('Oxidized rail web and foot',(.08,.049,.03),.67,.58,.0006))]:
  D['materials'][key]={'color':key};mats[key]=mat;M[key]=mat
 # Broad dust and water-stain mottling in the platform diffuse response.
 pm=M['v9platform'];pn=pm.node_tree.nodes;pl=pm.node_tree.links;pbs=pn.get('Principled BSDF');pt=pn.new('ShaderNodeTexCoord');pnoise=pn.new('ShaderNodeTexNoise');pnoise.inputs['Scale'].default_value=.65;pnoise.inputs['Detail'].default_value=4;pl.new(pt.outputs['Object'],pnoise.inputs['Vector']);pr=pn.new('ShaderNodeValToRGB');pr.color_ramp.elements[0].position=.22;pr.color_ramp.elements[0].color=(.056,.052,.041,1);pr.color_ramp.elements[1].position=.75;pr.color_ramp.elements[1].color=(.19,.175,.147,1);pl.new(pnoise.outputs['Fac'],pr.inputs[0]);pl.new(pr.outputs[0],pbs.inputs['Base Color'])
 M['frame']=surf('Extruded aluminium window rims',(.22,.25,.26),.91,.25,.0002)
 M['rubber']=surf('Window gasket elastomer',(.006,.009,.008),0,.78,.0003)
 M['interior']=surf('Shadowed carriage interior',(.07,.08,.068),0,.83,.001)
 M['seat']=surf('Grey blue interior bench',(.052,.079,.082),.23,.48,.0004)
 M['wheel']=surf('Forged steel wheel dish',(.043,.05,.052),.89,.35,.0003)
 M['tread']=surf('Burnished wheel tread',(.16,.18,.19),.98,.21,.0001)
 M['rust']=surf('Brake dust and aged fasteners',(.055,.033,.020),.5,.65,.0004)
 M['glass']=bpy.data.materials.new('Glazed open windows with real interior depth');M['glass'].use_nodes=True;bs=M['glass'].node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.76,.87,.85,1);bs.inputs['Roughness'].default_value=.08;bs.inputs['Transmission Weight'].default_value=1.0;bs.inputs['IOR'].default_value=1.45;bs.inputs['Coat Weight'].default_value=.15
 M['yellow']=colors['e4bd49'];M['dark']=colors['283638']
 return M

def refine_geometry(ob,color,verts,faces):
 mins=[min(v[i] for v in verts) for i in range(3)];maxs=[max(v[i] for v in verts) for i in range(3)];d=[maxs[i]-mins[i] for i in range(3)]
 if ob['train']:
  # Wheels are replaced by correctly profiled, rotating forged-steel assemblies.
  if color in ('303737','858a86'):return None
  if maxs[2]<1.05:
   verts=[v+Vector((0,0,.2175)) for v in verts]
  # Replace the original solid window backplate and flat overlay with open frames.
  if color=='aeb5af' and d[0]<.10 and 1.09<d[2]<1.16 and 1.1<d[1]<1.5:return None
  if color=='294748' and .90<d[2]<.97:return None
  if color=='e8e4d9' and d[0]>3 and d[1]>11 and d[2]>2.7:
   kept=[]
   for f in faces:
    vs=[verts[i] for i in f]
    onside=any(all(abs(v.x-x)<.012 for v in vs) for x in (-1.45,-4.55))
    if onside and min(v.z for v in vs)>=1.23 and max(v.z for v in vs)<=3.41:continue
    kept.append(f)
   faces=kept
   cuts=[-5.9,-5.545,-4.495,-2.65,-1.35,1.35,2.65,4.495,5.545,5.9]
   for x in (-1.45,-4.55):
    for lo,hi in zip(cuts[:-1],cuts[1:]):
     for yl,yh in ((1.24,2.19),(2.19,3.13),(3.13,3.4)):
      mid=(lo+hi)*.5
      if yl==2.19 and any(a<mid<b for a,b in [(-5.545,-4.495),(-2.65,-1.35),(1.35,2.65),(4.495,5.545)]):continue
      off=len(verts);verts.extend([P((x,yl,lo)),P((x,yh,lo)),P((x,yh,hi)),P((x,yl,hi))]);new=[(off,off+1,off+2),(off,off+2,off+3)]
      faces.extend(new if x>-3 else [tuple(reversed(f)) for f in new])
 else:
  if color=='c9ac65' and maxs[2]<1:return None
  if color=='c7c6bc' and .29<d[0]<.35 and 2.7<d[1]<2.9 and maxs[2]<.3:return None
  if color=='858a86':return verts,faces,'v9railhead' if d[2]<.09 else 'v9railweb'
  if color=='f5f0e4' and maxs[2]<.94:return verts,faces,'v9platform'
  if color=='c7c6bc' and mins[2]>.85 and maxs[2]<.9:return verts,faces,'v9grout'
 return verts,faces,None

def wheel_mesh():
 # Axial profile, with a dished web and polished outer running band.
 prof=[(0,-.085),(.105,-.085),(.16,-.035),(.285,-.014),(.325,-.062),(.370,-.062),(.370,.073),(.323,.073),(.285,.022),(.16,.040),(.105,.095),(0,.095)]
 vs=[];fs=[];segs=36
 for r,x in prof:
  for i in range(segs):
   a=i*math.tau/segs;vs.append((x,r*math.cos(a),r*math.sin(a)))
 for j in range(len(prof)-1):
  for i in range(segs):fs.append((j*segs+i,j*segs+(i+1)%segs,(j+1)*segs+(i+1)%segs,(j+1)*segs+i))
 me=bpy.data.meshes.new('Forged railway wheel radial section');me.from_pydata(vs,[],fs);me.materials.append(M['wheel']);me.materials.append(M['tread'])
 for i,p in enumerate(me.polygons):p.use_smooth=True;p.material_index=1 if 4*segs<=i<7*segs else 0
 return me

def add_details(train,box,rod,total_frames):
 wm=wheel_mesh();rng=random.Random(508)
 for car in range(-4,5):
  cz=car*12.35
  # Interior bench, floor and chrome poles are visible through actual side openings.
  floor=box('Carriage interior floor',(-3,1.20,cz),(2.78,.055,11.5),M['interior']);floor.parent=train
  for z in (-4.5,-2.0,2.0,4.5):
   seat=box('Interior stainless bench',(-3.93,1.57,cz+z),(.46,.12,1.5),M['seat'],.025);seat.parent=train
   pole=rod('Interior grab pole',(-2.72,1.22,cz+z),(-2.72,3.40,cz+z),.022,M['frame']);pole.parent=train
  for side in (-1,1):
   x=-3+side*1.55
   for z in (-5.02,-2,2,5.02):
    wid=1.05 if abs(z)>4 else 1.3
    for edge in (-1,1):
     rim=box('Window machined vertical edge',(x+side*.023,2.65,cz+z+edge*(wid/2+.045)),(.055,1.09,.072),M['frame'],.009);rim.parent=train
     rim=box('Window machined horizontal edge',(x+side*.023,2.65+edge*.515,cz+z),(.055,.067,wid+.16),M['frame'],.009);rim.parent=train
    pane_height=.40 if z in (-2,5.02) else .935
    pane_y=2.925 if pane_height<.5 else 2.66
    pane=box('Recessed sliding glass with transmissive depth',(x+side*.008,pane_y,cz+z),(.008,pane_height,wid),M['glass']);pane.parent=train
    for edge in (-1,1):
     g=box('Thin black glazing gasket',(x+side*.017,2.66+edge*.476,cz+z),(.012,.014,wid+.035),M['rubber']);g.parent=train
   gutter=rod('Subtle longitudinal rain gutter',(x,3.35,cz-5.85),(x,3.35,cz+5.85),.015,M['frame']);gutter.parent=train
  for bogie in (-3.84,3.84):
   for dz in (-.73,.73):
    for side in (-1,1):
     o=bpy.data.objects.new('Rotating forged wheel',wm);bpy.context.collection.objects.link(o);o.location=P((-3+side*.84,.8075,cz+bogie+dz));o.parent=train
     o.rotation_euler.x=0;o.keyframe_insert('rotation_euler',frame=1);o.rotation_euler.x=12.35/.37;o.keyframe_insert('rotation_euler',frame=total_frames+1)
     for fc in o.animation_data.action.fcurves:
      for k in fc.keyframe_points:k.interpolation='LINEAR'
     hub=rod('Axle bearing cap',(-3+side*.84,.8075,cz+bogie+dz),(-3+side*1.01,.8075,cz+bogie+dz),.091,M['frame']);hub.parent=train
  # Fine lower-edge drip details and seams break the toy-like uninterrupted panels.
  for z in (-5.84,5.84):
   line=box('End sheet-metal seam',(-1.445,2.28,cz+z),(.008,2.20,.012),M['rubber']);line.parent=train
 # Platform edge wear: tiny irregular chips rather than broad black stripes.
 for i in range(155):
  z=rng.uniform(-26,36);x=rng.uniform(6.22,6.46);w=rng.uniform(.008,.043);d=rng.uniform(.025,.16)
  chip=box('Worn safety line chip',(x,.887,z),(w,.0004,d),M['v9platform'])
 for i in range(75):
  z=rng.uniform(-22,35);h=rng.uniform(.012,.07)
  box('Concrete coping edge abrasion',(5.935,.76-h*.5,z),(.007,h,rng.uniform(.04,.20)),M['v9grout'])
 # Drain grilles at the platform back edge, with real slots.
 for z in (-7,7,22):
  box('Cast iron drain recess',(11.85,.882,z),(.42,.018,.75),M['dark'])
  for j in range(7):box('Drain grille bar',(11.85,.899,z-.29+j*.097),(.40,.012,.022),M['frame'])
 # A small hanging station sign moves barely perceptibly in the ambient air.
 sign=bpy.data.objects.new('Subtle swinging platform sign',None);bpy.context.collection.objects.link(sign);sign.location=P((8.7,4.47,7))
 q=box('Platform sign dark housing',(0,-.25,0),(1.7,.48,.09),M['dark'],.025);q.parent=sign;q.location=P((0,-.25,0))
 bpy.ops.object.text_add();tx=bpy.context.object;tx.name='Platform sign lettering';tx.data.body='01  |  LOCAL';tx.data.align_x='CENTER';tx.data.align_y='CENTER';tx.data.size=.20;tx.data.extrude=.0004;tx.data.materials.append(M['frame']);tx.parent=sign;tx.location=P((0,-.25,.052));tx.rotation_euler=(math.pi/2,0,0)
 sign.rotation_euler.y=0;sign.driver_add('rotation_euler',1).driver.expression=f'0.006*sin(2*pi*(frame-1)/{total_frames})'
 # Warm practical LED fixtures with subtle, stable emission (no blinking signage).
 lamp=surf('Warm practical fixture lens',(.7,.60,.40),0,.35,0);bs=lamp.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Color'].default_value=(1,.72,.40,1);bs.inputs['Emission Strength'].default_value=2.2
 for z in (3,11,19):
  box('Warm canopy linear fixture',(8.6,4.91,z),(.11,.045,1.5),lamp)
  d=bpy.data.lights.new('Soft station practical','AREA');d.energy=14;d.shape='RECTANGLE';d.size=1.4;d.size_y=.13;d.color=(1,.76,.48);ob=bpy.data.objects.new('Soft station practical',d);bpy.context.collection.objects.link(ob);ob.location=P((8.6,4.84,z));ob.rotation_euler=(0,0,0)

def ballast_mesh(material_factory):
 rng=random.Random(83);mats=[surf('Ballast mineral '+str(i),c,0,.96,.0008) for i,c in enumerate([(.065,.064,.059),(.087,.080,.067),(.11,.105,.09),(.043,.048,.049),(.13,.12,.102),(.065,.050,.036)])]
 vs=[];fs=[];mi=[]
 for i in range(23000):
  x=rng.uniform(-7.3,5.6);z=rng.uniform(-18,40)
  # Keep stones below concrete sleeper tops and outside the running rail crown.
  y=rng.uniform(.11,.165);r=rng.uniform(.014,.036);rz=r*rng.uniform(.65,1.5);ang=rng.random()*math.tau;off=len(vs)
  for j in range(6):
   a=ang+j*math.tau/6;vs.append(P((x+r*math.cos(a),y+rng.uniform(-.007,.008),z+rz*math.sin(a))))
  vs.extend([P((x+r*.13,y+r*.7,z)),P((x-r*.1,y-r*.5,z))]);idx=rng.randrange(len(mats))
  for j in range(6):fs.extend([(off+j,off+(j+1)%6,off+6),(off+(j+1)%6,off+j,off+7)]);mi.extend([idx,idx])
 me=bpy.data.meshes.new('Centimetre-scale mixed ballast aggregate');me.from_pydata(vs,[],fs);me.update()
 for m in mats:me.materials.append(m)
 for p,k in zip(me.polygons,mi):p.material_index=k
 ob=bpy.data.objects.new('Dense scale-correct angular ballast',me);bpy.context.collection.objects.link(ob)
