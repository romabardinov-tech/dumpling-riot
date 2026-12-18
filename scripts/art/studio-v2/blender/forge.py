"""Dumpling Riot V2. Original mechanical assemblies. Blender 5.2 / Cycles CPU.
blender -b --factory-startup --threads 3 --python-exit-code 1 --python forge.py -- press [preview|final]
"""
import bpy
import math
from math import cos,sin,pi,radians
from mathutils import Vector
from pathlib import Path
import sys,time,json

args=sys.argv[sys.argv.index('--')+1:]
asset=args[0]
stage=args[1] if len(args)>1 else 'preview'
root=Path(__file__).resolve().parent
dest=root/'source'/asset
dest.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name={'press':'Kiln 17 • crimping station','fan':'Salt mine • ventilation'}[asset]
sc.render.engine='CYCLES'
sc.cycles.device='CPU'
sc.cycles.samples=6 if stage=='preview' else 12
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=False
sc.cycles.use_animated_seed=False
sc.cycles.seed=26
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=2
sc.cycles.sample_clamp_indirect=3.0
sc.render.threads_mode='FIXED'
sc.render.threads=3
sc.render.film_transparent=True
sc.render.resolution_x=576
sc.render.resolution_y=448
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.use_persistent_data=True
sc.render.fps=6 if asset=='press' else 12
sc.render.filepath='//frames/beauty-'
sc.frame_start=1
sc.frame_end=12
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.25
sc.world=bpy.data.worlds.new('Furnace haze')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.092,.106,.152,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.58

def rgb(code):
    return tuple((int(code[i:i+2],16)/255.)**2.2 for i in [0,2,4])+(1,)

def surface(name,lo,hi,metal=.6,rough=.44,scale=3,rust=False,glow=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=rgb(hi)
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    shader=nodes.get('Principled BSDF')
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    coords=nodes.new('ShaderNodeTexCoord')
    coords.location=(-970,60)
    grain=nodes.new('ShaderNodeTexNoise')
    grain.location=(-740,100)
    grain.inputs['Scale'].default_value=scale
    grain.inputs['Detail'].default_value=5.0
    grain.inputs['Roughness'].default_value=.68
    grain.inputs['Distortion'].default_value=.32
    link(coords.outputs['Object'],grain.inputs['Vector'])
    pat=nodes.new('ShaderNodeValToRGB')
    pat.location=(-470,160)
    pat.color_ramp.elements[0].position=.29
    pat.color_ramp.elements[0].color=rgb(lo)
    pat.color_ramp.elements[1].position=.69
    pat.color_ramp.elements[1].color=rgb(hi)
    if rust:
        pat.color_ramp.elements.new(.392).color=rgb('6b3325')
        pat.color_ramp.elements.new(.435).color=rgb(lo)
    link(grain.outputs['Fac'],pat.inputs[0])
    link(pat.outputs[0],shader.inputs['Base Color'])
    if rough>.27:
        bump=nodes.new('ShaderNodeBump')
        bump.location=(-380,-120)
        bump.inputs['Strength'].default_value=.34
        bump.inputs['Distance'].default_value=.075
        link(grain.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs[0],shader.inputs['Normal'])
    if glow:
        shader.inputs['Emission Color'].default_value=rgb(hi)
        shader.inputs['Emission Strength'].default_value=glow
    return m

iron=surface('Weathered blue iron','201e24','737776',.65,.53,2.4,True)
pitch=surface('Deep channels','0c090f','292531',.27,.79,4)
steel=surface('Oiled steel grain','464249','9b9990',.77,.35,4.2)
bright=surface('Brushed nickel','847368','efd6ae',.78,.29,5.1)
chrome=surface('Hydraulic rods','5b5e66','e3e3da',.84,.22,2.5)
brass=surface('Ochre brass','754723','d39a55',.66,.47,4.1)
copper=surface('Copper feeds','592722','b85a2c',.66,.39,3)
oxblood=surface('Kiln enamel','42191c','a4442e',.44,.45,3.8,True)
patina=surface('Oxidized cast metal','243b3a','638879',.45,.52,3.2,True)
bone=surface('Faded porcelain','9f835b','e9dbad',.05,.48,6)
amber=surface('Kiln slit','c65f1c','fc7a2c',.02,.58,2,False,1.08)
red=surface('Status glass','601516','f33815',.12,.32,4,False,1.35)
scene_group=None
def group(name):
    global scene_group
    scene_group=bpy.data.collections.new(name)
    sc.collection.children.link(scene_group)

def mount(obj,mat=None,bevel=0,parent=None,shade=False):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    scene_group.objects.link(obj)
    if parent:
        obj.parent=parent
    if mat:
        obj.data.materials.append(mat)
    if bevel>0:
        edge=obj.modifiers.new('Broken edge','BEVEL')
        edge.width=bevel
        edge.segments=3
        edge.harden_normals=True
        edge.limit_method='ANGLE'
        edge.angle_limit=.50
        norm=obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
        norm.keep_sharp=True
    if shade:
        for face in obj.data.polygons:
            if len(face.vertices)<=4:
                face.use_smooth=True
    return obj

def box(name,p,sz,mat,bevel=.035,parent=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot)
    obj=bpy.context.object
    obj.name=name
    for v in obj.data.vertices:
        v.co.x*=sz[0]; v.co.y*=sz[1]; v.co.z*=sz[2]
    return mount(obj,mat,min(bevel,min(sz)*.33),parent)

def drum(name,p,r,length,mat,axis='z',bevel=.022,parent=None,sides=48):
    rot={'z':(0,0,0),'y':(pi/2,0,0),'x':(0,pi/2,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides,radius=r,depth=length,location=p,rotation=rot)
    obj=bpy.context.object
    obj.name=name
    return mount(obj,mat,min(bevel,length*.32,r*.3),parent,sides>10)

def ring(name,p,r,w,mat,axis='y',parent=None):
    rot={'y':(pi/2,0,0),'z':(0,0,0),'x':(0,pi/2,0)}[axis]
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=64,minor_segments=10,location=p,rotation=rot)
    obj=bpy.context.object
    obj.name=name
    return mount(obj,mat,0,parent,True)

def pipe(name,pts,w,mat,parent=None,curve=True):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.resolution_u=8
    data.bevel_depth=w
    data.bevel_resolution=3
    data.use_fill_caps=True
    sp=data.splines.new('BEZIER' if curve else 'POLY')
    keys=sp.bezier_points if curve else sp.points
    keys.add(len(pts)-1)
    for k,p in zip(keys,pts):
        k.co=p if curve else (*p,1)
        if curve:
            k.handle_left_type=k.handle_right_type='AUTO'
    return mount(bpy.data.objects.new(name,data),mat,0,parent)

def empty(name,p=(0,0,0)):
    ob=bpy.data.objects.new(name,None)
    ob.empty_display_size=.33
    ob.location=p
    return mount(ob)

def bolt(x,y,z,r=.069,mat=bright,par=None):
    drum('Hex head',(x,y,z),r,.083,mat,'y',.007,par,6)
def flange(name,p,r,mat,count=8):
    x,y,z=p
    drum(name,p,r,.13,mat,'y')
    for i in range(count):
        a=2*pi*(i+.5)/count
        bolt(x+.83*r*cos(a),y-.09,z+.83*r*sin(a),.066 if r<1 else .089,bright)
def vents(p,count,dx,sz,mat):
    for i in range(count):
        box('Louvre',(p[0]+(i-(count-1)/2)*dx,p[1],p[2]),sz,mat,.012)
def gauge(x,y,z,r,parent=None):
    drum('Manometer shell',(x,y,z),r,.16,brass,'y',parent=parent)
    drum('Porcelain dial',(x,y-.095,z),r*.84,.034,bone,'y',parent=parent)
    ring('Rolled rim',(x,y-.121,z),r*.85,r*.088,bright,parent=parent)
    for i in range(7):
        a=(i/6*1.35-.18)*pi
        box('Tick',(x+r*.62*cos(a),y-.13,z+r*.62*sin(a)),(.045,.018,.019),pitch,.005,parent,(0,-a,0))
    box('Needle',(x+r*.13,y-.148,z+r*.14),(.72*r,.022,.031),oxblood,.008,parent,(0,-.8,0))
    bolt(x,y-.15,z,.042,iron,parent)
def feed(x,y,z,w,h,mat):
    pipe('Crooked feed',[(x,y,z),(x,y,z+h*.5),(x,y,z+h-.23),(x+.07*w,y-.06,z+h-.055),(x+.23*w,y-.07,z+h),(x+w,y-.07,z+h)],.098,mat)
    for k in (.19,.78):
        drum('Compression nut',(x,y,z+k*h),.14,.135,steel,sides=8)
        ring('Ferrule',(x,y,z+k*h-.068),.113,.016,brass,'z')

def platform(width,depth):
    group('01  •  plinth and hold-downs')
    for s in (-1,1):
        for d in (-1,1):
            box('Machine shoe',(s*(width/2-.48),d*depth*.335,.12),(.85,.66,.23),pitch,.04)
            box('Foot casting',(s*(width/2-.48),d*depth*.335,.235),(.82,.64,.18),steel)
    box('Machine bed',(0,0,.409),(width,depth,.36),iron,.078)
    box('Step lip',(0,0,.592),(width+.08,depth+.07,.105),steel,.026)
    for i in range(7):
        bolt((i-3)*(width/7),-depth/2-.03,.435,.06,brass)

def press():
    platform(6.7,2.12)
    group('02  •  furnace and guide rails')
    box('Back chamber',(0,.52,2.65),(4.65,.55,4.12),iron,.125)
    box('Refractory lining',(0,.18,2.45),(3.86,.24,3.37),pitch,.08)
    for j in range(11):
        x=(j-5)*.298
        box('Coal grille',(x,.05,1.84),(.154,.09,1.77),oxblood)
        box('Open vent',(x,-.01,1.91),(.071,.077,1.44),amber)
    for s in (-1,1):
        x=s*2.08
        box('Fluted key wall',(x,-.06,2.7),(.74,1.61,4.11),oxblood,.11)
        box('Shoulder armour',(x,-.94,2.693),(.56,.22,3.87),iron,.063)
        box('Guide groove',(x,-1.06,2.693),(.18,.065,3.61),pitch,.024)
        for q in (-.20,.20):
            box('Wear strip',(x+q,-1.093,2.693),(.058,.079,3.57),brass,.012)
        for h in (.905,4.033):
            box('Slider block',(x,-.895,h),(.838,.58,.41),steel,.057)
            for q in (-.26,.26):
                bolt(x+q,-1.216,h)
        for h in (1.11,3.70):
            drum('Bearing seat',(s*1.49,-.745,h),.22,.29,brass)
        drum('Polished guide',(s*1.49,-.745,2.31),.119,2.94,chrome)
    box('Fixed platen',(0,-.46,.914),(3.48,1.55,.545),iron,.081)
    box('Tool seat',(0,-.47,1.177),(2.871,1.43,.148),bright,.041)
    box('Die seat',(0,-.655,1.275),(1.931,.904,.072),pitch,.047)
    for i in range(-2,3):
        box('Hot workpiece',(i*.367,-.655,1.314),(.307,.764,.068),amber,.028)
    vents((0,-1.26,.903),11,.25,(.09,.053,.246),pitch)
    group('03  •  cylinder and compression head')
    box('Cross casting',(0,-.09,4.54),(5.43,1.98,.758),oxblood,.142)
    box('Oxide lip',(0,-.13,4.227),(5.23,1.99,.18),steel)
    box('Cast panel',(0,-1.06,4.606),(4.89,.124,.547),iron,.048)
    for s in (-1,1):
        vents((s*1.47,-1.137,4.591),6,.207,(.106,.054,.324),pitch)
        bolt(s*2.25,-1.15,4.59,.102)
    for i in (-1,0,1):
        box('Foundry tally',(i*.181,-1.146,4.60),(.095,.089,.294),brass,.012,rot=(0,.25,0))
    drum('Hydraulic body',(0,-.27,5.228),.874,.77,iron)
    for h in (4.982,5.50):
        drum('Cylinder collar',(0,-.27,h),.959,.163,brass)
    drum('Seal plate',(0,-.27,5.657),.742,.142,steel)
    ring('Cap seam',(0,-.27,5.719),.522,.036,pitch,'z')
    drum('Drain bolt',(0,-.27,5.765),.258,.112,iron,sides=6)
    drum('Drain brass seal',(0,-.27,5.738),.324,.031,brass)
    for i in range(10):
        a=i*pi/5
        drum('Retaining bolt',(.731*cos(a),-.27+.731*sin(a),5.603),.066,.12,bright,sides=6)
    for h,r,m in [(4.034,.814,iron),(3.86,.664,brass),(3.698,.551,steel)]:
        drum('Packing gland',(0,-.518,h),r,.22,m)
    # The moving parent origin sits at the contact face. An idle dwell is followed by
    # a short down stroke, then the slower hydraulic recovery. Key 13 equals key 1.
    ram=empty('RAM • Z only, pressure dwell')
    drum('Oil-sheened shaft',(0,-.52,1.40),.373,1.83,chrome,parent=ram)
    drum('Cylinder foot',(0,-.52,.571),.63,.19,brass,parent=ram)
    box('Travelling die',(0,-.517,.30),(2.51,1.443,.517),steel,.063,ram)
    box('Press face',(0,-.517,.072),(2.19,1.355,.138),pitch,.035,ram)
    box('Socket strip',(0,-1.241,.327),(2.28,.071,.32),pitch,.036,ram)
    for i in range(-3,4):
        box('Warning enamel',(i*.286,-1.284,.326),(.152,.054,.306),brass,.012,ram,(0,.38,0))
    for s in (-1,1):
        drum('Linear bush',(1.49*s,-.745,.314),.215,.493,steel,parent=ram)
        box('Guide arm',(1.282*s,-.695,.33),(.481,.524,.348),iron,.047,ram)
    for i,h in enumerate([2.829,2.821,2.745,2.317,1.63,1.354,1.354,1.525,1.86,2.23,2.55,2.75,2.829]):
        ram.location.z=h
        ram.keyframe_insert(data_path='location',index=2,frame=i+1)
    group('04  •  pump, gauges and brass feed')
    drum('Surge tank',(-2.861,.06,2.30),.449,3.162,patina)
    for h in (.86,1.381,3.227,3.84):
        drum('Tank hoop',(-2.861,.06,h),.494,.136,steel)
    drum('Valve seat',(-2.861,.06,4.027),.289,.31,brass)
    feed(-2.861,.06,4.1,2.126,1.159,copper)
    feed(2.98,.318,2.298,-2.46,2.991,brass)
    feed(3.319,.481,.674,-1.34,3.987,copper)
    box('Pump housing',(2.878,-.08,1.629),(.864,1.421,1.921),patina,.12)
    flange('Maintenance hatch',(2.869,-.85,1.493),.457,iron,6)
    ring('Impeller seal',(2.869,-.96,1.491),.284,.058,copper)
    drum('Hatch plug',(2.869,-.94,1.491),.115,.154,brass,'y',sides=6)
    gauge(2.883,-.855,2.284,.275)
    gauge(-2.87,-.47,3.292,.311)
    pipe('Pressure lead',[(-2.858,-.36,2.958),(-2.691,-.974,2.791),(-2.495,-1.25,1.683),(-2.22,-1.06,1.531)],.045,pitch)
    for i in range(3):
        box('Pilot light',(2.674+i*.203,-.845,.946),(.116,.081,.133),red if i==0 else brass)
    group('05  •  hinged guards and step')
    for s in (-1,1):
        for x in (1.862,3.278):
            drum('Guard post',(s*x,-1.373,1.205),.058,1.224,brass)
            drum('Guard socket',(s*x,-1.373,.634),.108,.178,steel)
            box('Cantilever',(s*x,-1.12,.557),(.181,.793,.121),iron)
        for h in (1.168,1.79):
            drum('Guard rail',(s*2.569,-1.373,h),.061,1.502,brass,'x')
        for i in range(4):
            box('Kick plate grille',(s*(2.131+i*.278),-1.383,.876),(.044,.045,.528),steel)
    light('Coal spill',(0,-.57,1.67),(0,-.712,3.24),51,1.26,(1,.217,.061))

def light(name,position,target,power,size,rgb):
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power
    lamp.shape='DISK'
    lamp.size=size
    lamp.color=rgb
    ob=mount(bpy.data.objects.new(name,lamp))
    ob.location=position
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob

def deliver():
    globals()[asset]()
    group('09  •  Orthographic studio')
    light('North window',(-4.3,-4.91,8.52),(0,0,2.1),980,4.52,(.70,.845,1))
    light('Fire reflection',(5.02,-4.31,4.11),(0,-.8,2.1),420,3.8,(1,.414,.207))
    light('Canopy rim',(1.2,2.74,7.526),(0,0,2.75),631,3.483,(.481,.715,.86))
    light('Skylight',(-1.36,-6.22,2.823),(0,0,2.551),190,5.121,(1,.685,.473))
    tilt=radians(22)
    focus=2.93 if asset=='press' else 2.98
    cam=bpy.data.cameras.new('Cell 288x224')
    cam.type='ORTHO'
    cam.ortho_scale=8.561 if asset=='press' else 8.67
    ob=mount(bpy.data.objects.new('Front elevation',cam))
    ob.location=(0,-18*cos(tilt),focus+18*sin(tilt))
    ob.rotation_euler=(pi/2-tilt,0,0)
    sc.camera=ob
    sc.frame_set(1)
    if stage!='preview':
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(dest/(asset+'.blend')))
    if stage!='preview-plain':
        depth=bpy.data.materials.new('Camera-space Z [white near]')
        depth.use_nodes=True
        nodes=depth.node_tree.nodes
        link=depth.node_tree.links.new
        info=nodes.new('ShaderNodeCameraData')
        remap=nodes.new('ShaderNodeMapRange')
        remap.inputs[1].default_value=15.47
        remap.inputs[2].default_value=20.24
        remap.inputs[3].default_value=.99
        remap.inputs[4].default_value=.12
        ink=nodes.new('ShaderNodeEmission')
        link(info.outputs['View Z Depth'],remap.inputs[0])
        link(remap.outputs[0],ink.inputs[0])
        link(ink.outputs[0],nodes.get('Material Output').inputs[0])
        bpy.context.view_layer.material_override=depth
        sc.view_settings.view_transform='Raw'
        sc.view_settings.look='None'
        sc.view_settings.exposure=0
        sc.render.film_transparent=False
        sc.world.node_tree.nodes.get('Background').inputs[1].default_value=0
        sc.cycles.use_denoising=False
        sc.cycles.samples=3
        sc.render.filepath=str(dest/('depth-final.png' if stage=='final' else 'depth.png'))
        bpy.ops.render.render(write_still=True)
        bpy.context.view_layer.material_override=None
        sc.view_settings.view_transform='AgX'
        sc.view_settings.look='AgX - Medium High Contrast'
        sc.view_settings.exposure=-.25
        sc.render.film_transparent=True
        sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.58
        sc.cycles.use_denoising=True
        sc.cycles.samples=6 if stage=='preview' else 12
    for i in range(12 if stage=='final' else 1):
        sc.frame_set(i+1)
        sc.render.filepath=str(dest/(('frame-%02d.png'%i) if stage=='final' else 'preview.png'))
        bpy.ops.render.render(write_still=True)
        print('Finished',asset,stage,i,flush=True)

def blade_model(angle,axis):
    # A swept, twisted backward-curved impeller with a hemmed outer lip.
    samples=18
    vertices=[]
    for j in range(10):
        u=j/9
        r=.29+1.66*u
        width=.22+.47*sin(u*1.91)
        sweep=-.27+u*u*.63
        for i in range(samples+1):
            t=(i/samples-.5)*2
            phi=sweep+t*width*.51
            radius=r-.128*t*t*u**3
            depth=-.796+.105*t*(1-u*.35)+.052*t*t+.052*sin(u*pi)
            vertices.append((radius*sin(phi),depth,radius*cos(phi)))
    n=samples+1
    faces=[]
    for j in range(9):
        for i in range(samples):
            k=j*n+i
            faces.append((k,k+1,k+n+1,k+n))
    data=bpy.data.meshes.new('Twisted vane')
    data.from_pydata(vertices,[],faces)
    data.update()
    blade=mount(bpy.data.objects.new('Forged vane',data),steel,parent=axis,shade=True)
    blade.rotation_euler.y=angle
    gauge=blade.modifiers.new('Thickness','SOLIDIFY')
    gauge.thickness=.045
    bevel=blade.modifiers.new('Rounded lip','BEVEL')
    bevel.width=.018
    bevel.segments=2
    for i in (0,10):
        pts=[(x,y-.027,z) for x,y,z in vertices[i::n][1:]]
        rib=pipe('Rolled reinforcement',pts,.029,brass if i==0 else iron,None)
        rib.parent=axis
        rib.rotation_euler.y=angle
    low=vertices[8*n:9*n:3]
    hem=pipe('Blade hem',[(x,y-.029,z) for x,y,z in low],.033,patina)
    hem.parent=axis
    hem.rotation_euler.y=angle

def fan():
    platform(6.78,1.691)
    group('02  •  extractor shell and louvres')
    z=3.046
    box('Foam-lined backbox',(0,.527,z-.12),(4.76,.618,4.64),iron,.201)
    for s in (-1,1):
        for t in (-1,1):
            box('Corner bracket',(s*2.091,-.021,z+2.068*t),(.622,.713,.618),patina,.082)
            bolt(s*2.125,-.401,z+2.108*t,.118)
        box('Support channel',(s*2.155,.125,1.343),(.381,.842,1.582),iron,.076)
    drum('Patinated duct',(0,.06,z),2.511,.864,patina,'y',.055,sides=92)
    drum('Ventilation duct',(0,-.394,z),2.039,.098,pitch,'y',.019,sides=92)
    for i in range(-5,6):
        w=2*(1.951**2-(i*.349)**2)**.5
        box('Damper blade',(0,-.466,z+i*.349),(w,.113,.156),iron,.031,rot=(.334,0,0))
    ring('Inlet black gasket',(0,-.445,z),2.142,.177,pitch)
    ring('Rolled copper edge',(0,-.489,z),2.334,.158,copper)
    ring('Cowl channel',(0,-.545,z),2.240,.175,patina)
    ring('Guide band',(0,-.673,z),2.112,.065,brass)
    ring('Shadow joint',(0,-.674,z),2.011,.053,pitch)
    for i in range(16):
        a=2*pi*(i+.5)/16
        x=2.28*sin(a)
        y=z+2.28*cos(a)
        drum('Standoff',(x,-.638,y),.148,.183,iron,'y')
        bolt(x,-.745,y,.09,bright)
    group('03  •  rotor • five vanes, 72 degrees per loop')
    shaft=empty('ROTOR • Y drive',(0,0,z))
    for j in range(5):
        a=2*pi*j/5
        blade_model(a,shaft)
    # The rotor is five-fold symmetric. The cycle advances by one blade pitch.
    for i in range(13):
        shaft.rotation_euler.y=2*pi*i/(12*5)
        shaft.keyframe_insert(data_path='rotation_euler',index=1,frame=i+1)
    group('04  •  throat guard and spindle')
    ring('Outer intake guard',(0,-1.03,z),1.971,.065,iron)
    ring('Safety wire',(0,-1.078,z),1.477,.024,brass)
    ring('Safety wire',(0,-1.083,z),.999,.021,iron)
    for i in range(3):
        a=2*pi*i/3
        def spoke(radius,depth):
            return (radius*sin(a),depth,z+radius*cos(a))
        pipe('Truss',[spoke(.30,-1.123),spoke(1.055,-1.113),spoke(1.88,-1.096),spoke(2.07,-.886),spoke(2.15,-.678)],.068,iron)
        box('Guard clamp',spoke(2.008,-1.036),(.289,.152,.396),steel,.044,rot=(0,a,0))
        bolt(*spoke(2.036,-1.153),.084,brass)
    flange('Axle box',(0,-1.074,z),.599,iron)
    ring('Bearing',(0,-1.156,z),.356,.077,brass)
    drum('Oil plug',(0,-1.204,z),.278,.16,patina,'y',.035,sides=12)
    bolt(0,-1.349,z,.128,bright)
    group('05  •  paired risers and emergency disconnect')
    for s in (-1,1):
        x=s*2.801
        drum('Supply riser',(x,.019,2.185),.341,3.126,patina)
        for h in (.781,1.534,3.268,3.76):
            drum('Collar',(x,.019,h),.386,.156,steel)
        feed(x,.019,3.741,-s*.813,1.088,brass)
        feed(s*3.296,.228,.61,-s*1.42,3.491,copper)
        ring('Pressure tee',(x,-.311,2.478),.233,.079,copper)
        drum('Access plate',(x,-.366,2.478),.206,.118,iron,'y',sides=8)
        bolt(x,-.451,2.478,.073,bright)
    drum('Lower header',(0,-.379,.747),.131,5.693,copper,'x')
    for i in (-2.32,-1.26,1.26,2.32):
        drum('Anchor',(i,-.379,.747),.173,.126,steel,'x')
    box('Cutout housing',(2.907,-.467,1.486),(.771,.38,1.282),oxblood,.087)
    box('Switchplate',(2.907,-.671,1.486),(.612,.112,.944),iron,.052)
    vents((2.907,-.741,1.347),4,.109,(.05,.049,.368),pitch)
    for j in (-1,0,1):
        drum('Pilot',(2.907+j*.172,-.797,1.762),.06,.092,amber if j==0 else red,'y')
    gauge(-2.817,-.427,1.95,.329)
    pipe('Steam line',[(-2.432,.142,4.998),(-2.89,.113,4.848),(-2.675,-.236,3.495),(-2.702,-.491,2.906),(-2.817,-.378,2.122)],.049,pitch)
    light('Corroded fins',(-3.2,-4.43,3.85),(0,-.86,3.23),215,1.971,(.362,.864,.873))

if __name__=='__main__':deliver()
