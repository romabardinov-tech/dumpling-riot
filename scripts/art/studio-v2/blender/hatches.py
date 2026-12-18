"""Six original hinged castings for narrow secret-route entrances. Blender 5.2.
blender -b --factory-startup --threads 3 --python-exit-code 1 --python hatches.py -- press final
The 'press' argument initializes the common studio and materials in forge.py.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import forge
from forge import *
from mathutils import Vector

dest=root/'source'/'hatches'
dest.mkdir(exist_ok=True,parents=True)
sc.name='Six sealed service tunnels'
sc.render.resolution_x=256
sc.render.resolution_y=192
sc.render.filepath='//frame-'
sc.render.fps=6
sc.frame_start=1
sc.frame_end=24
sc.view_settings.exposure=-.72
sc.cycles.samples=10 if stage=='final' else 4
bpy.context.preferences.filepaths.save_version=0
grout=surface('Soot and grout','17141a','2f2526',.08,.765,6)
ceramic=surface('Smoked ceramic','4f6966','bcb6a4',.16,.34,4.2,True)
mineral=surface('Limestone','484039','998a7d',.13,.77,4.725)
slate=surface('Weathered slate','252329','625c5b',.15,.85,3.8)
moss=surface('Lichen','152218','71753b',.05,.91,4.4)
bark=surface('Stained oak','241811','81421c',.16,.89,2.4)
gold=surface('Aged gilding','9b5b28','f2c476',.65,.35,4.62)
plum=surface('Wine enamel','442133','a34b5b',.215,.32,4.98,True)
viridian=surface('Malachite','0f262a','3a826d',.28,.4,4.22)
murk=surface('Cold abyss','030409','0c0b10',.015,.91,1.62)
for m in [grout,mineral,slate,moss,bark]:
    for node in m.node_tree.nodes:
        if node.type=='BUMP':
            node.inputs['Strength'].default_value=.69
            node.inputs['Distance'].default_value=.128

def slab(name,xy,h,t,mat,bevel=.035,parent=None):
    """Planar outline for individually fractured stone and enamel relief."""
    verts=[(x,y,h-v) for v in (t/2,-t/2) for x,y in xy]
    n=len(xy)
    area=sum(x*xy[(i+1)%n][1]-y*xy[(i+1)%n][0] for i,(x,y) in enumerate(xy))
    order=list(range(n))
    if area<0:order.reverse()
    faces=[tuple(reversed(order)),tuple(i+n for i in order)]
    for i,k in enumerate(order):
        nxt=order[(i+1)%n]
        faces.append((k,nxt,nxt+n,k+n))
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    return mount(bpy.data.objects.new(name,data),mat,bevel,parent)

def stud(x,y,z,mat=bright,r=.076):
    drum('Captive bolt',(x,y,z),r,.062,mat,sides=6,bevel=.007)

def cast(x,y,z,r,mat):
    drum('Hold-down plate',(x,y,z),r,.074,mat,sides=12)
    stud(x,y,z+.046,brass,r*.558)

def seam(points,w,mat=pitch):
    pipe('Broken seam',points,w,mat,curve=False)

def worn_root(pts,thickness,mat):
    v=pipe('Buried root',pts,thickness,mat)
    for i,point in enumerate(v.data.splines[0].bezier_points):
        point.radius=1.09-.923*i/(len(pts)-1)
    return v

def socket(kind,trim):
    # Subfloor and ladder are below the original floor plane.
    box('Throat',(0,0,-.303),(3.611,2.071,.081),murk,.052)
    for s in (-1,1):
        box('Shaft liner',(1.714*s,0,-.066),(.191,2.016,.501),pitch,.041)
        box('Retaining edge',(0,s*.967,-.066),(3.437,.151,.501),grout,.047)
        box('Threshold',(0,1.11*s,.14),(3.81,.26,.187),trim,.051)
        box('Reveal',(s*1.831,0,.128),(.276,2.36,.206),trim,.065)
        box('Inner rim',(s*1.676,0,.154),(.052,1.929,.124),steel if kind<4 else slate)
        box('Gasket',(0,s*.951,.213),(3.42,.09,.062),pitch)
    for y in (-.81,.81):
        box('Header bevel',(0,y,-.235),(3.242,.111,.1),grout)
    for s in (-1,1):
        rail=iron if kind<4 else trim
        box('Sunken lip',(s*1.551,0,-.013),(.124,1.69,.184),rail,.017)
        box('Shaft end',(0,-.793,-.095),(3.174,.158,.132),rail,.021)
        pipe('Access rail',[(s*.461,.856,.159),(s*.461,.614,.066),(s*.461,-.282,-.286)],.042,rail,curve=False)
    for i in range(4):
        drum('Access step',(0,.632-i*.256,.061-i*.101),.048,.901,steel if i==0 else iron,'x')
    for s in (-1,1):
        box('Upper lip',(s*1.05,.683,.059),(.795,.243,.216),trim)
        box('Upper lip',(s*1.05,.449,-.094),(.795,.185,.195),rail)
    for s in (-1,1):
        x=s*1.006
        box('Hinge saddle',(x,1.155,.195),(.804,.322,.16),iron)
        drum('Pin',(x,1.029,.302),.093,1.046,steel,'x')
        for d in (-1,1):
            drum('Knuckle',(x+d*.345,1.029,.302),.132,.214,brass if kind!=4 else steel,'x')
        for y in (-.83,.819):
            cast(s*1.857,y,.25,.109,iron if kind<4 else slate)
    if kind==0:
        for i in range(-3,4):
            box('Lower mosaic',(i*.476,-1.207,.185),(.453,.179,.134),ceramic)
        for s in (-1,1):
            for i in range(-1,2):
                box('Tile nib',(s*2.034,i*.537,.137),(.201,.51,.167),ceramic)
    elif kind==1:
        for s in (-1,1):
            drum('Pump connection',(2.042*s,-.022,.19),.161,1.893,copper,'y')
            for j in (-1,0,1):
                drum('Water seal',(2.042*s,.727*j,.19),.19,.143,patina,'y')
            box('Guide',(s*.975,-1.171,.244),(.875,.146,.069),brass)
    elif kind==2:
        for s in (-1,1):
            for j in range(5):
                box('Checker',(s*2.02,.413*(j-2),.128),(.199,.383,.166),plum if j%2==0 else bone,.025)
        for i in range(-5,6):
            box('Brass key',(i*.27,-1.148,.217),(.197,.154,.059),gold if i%2 else plum,.021)
    elif kind==3:
        for s in (-1,1):
            box('Ribbed brace',(s*2.057,.001,.149),(.243,1.884,.198),iron)
            for i in range(-2,3):
                box('Grip step',(s*2.057,i*.362,.229),(.255,.138,.119),brass if i%2 else steel)
    elif kind==4:
        for s in (-1,1):
            for i in range(5):
                box('Jagged paver',(s*(2.006+.055*cos(i*3+s)),-.84+.42*i,.169),
                    (.382,.395,.216),mineral if i%2==0 else slate,.051,rot=(0,.061*s,.1*sin(6*i+1+s)))
        for j in range(7):
            box('Rubble',(-1.532+j*.507,-1.183,.156),(.458,.284,.19),mineral if j%2 else slate,.061,rot=(0,0,.08*cos(j*2.4)))
        worn_root([(-1.76,-1.049,.276),(-1.551,-1.193,.296),(-1.12,-1.19,.246),(-.91,-1.082,.245)],.098,moss)
    else:
        for s in (-1,1):
            worn_root([(s*1.787,1.221,.067),(s*2.005,.777,.345),(s*1.961,.269,.318),(s*2.109,-.367,.279),(s*1.896,-1.04,.398),(s*1.36,-1.163,.262),(s*.768,-1.156,.22)],.257,bark)
            worn_root([(s*1.751,1.101,.252),(s*2.132,.865,.374),(s*2.036,.1,.414),(s*2.226,-.168,.315),(s*2.256,-.864,.135)],.144,moss)
            for j in range(3):
                x=s*(2.064+.073*j); y=.42*j-.822
                drum('Shelf fungus',(x,y,.383),.142+.02*j,.11,oxblood if j%2 else brass,sides=9,bevel=.027)

def ceramic_lid():
    for s in (-1,1):
        box('Broken drain cheek',(s*1.37,0,.396),(.512,1.795,.104),iron)
        for k in (-1,0,1):
            box('Glazed ceramic',(s*1.388,.58*k,.466),(.443,.551,.11),ceramic,.037)
        box('Grate side',(s*1.085,.003,.411),(.106,1.751,.109),steel)
    for i in range(-3,4):
        box('Slotted drain',(i*.292,0,.413),(.155,1.682,.141),steel,.043)
    for y in (-.698,.698):
        box('Holdfast',(0,y,.467),(2.122,.132,.086),brass,.021)
        for s in (-1,1):
            stud(s*.903,y,.527,iron)
    seam([(1.576,.856,.526),(1.469,.545,.526),(1.293,.599,.526),(1.16,.367,.526)],.023)

def valve_lid():
    for y in (-.698,.698):
        box('Tank edge',(0,y,.388),(3.154,.192,.134),patina)
    for s in (-1,1):
        for i in range(4):
            box('Heat sink',(s*(.87+i*.195),.022,.421),(.108,1.161-.106*i,.123),brass if i==0 else steel,.024)
    drum('Valve nest',(0,0,.414),.795,.169,iron)
    ring('Bronze inlet',(0,0,.495),.685,.054,brass,'z')
    ring('Quarter turn',(0,0,.666),.586,.096,oxblood,'z')
    for i in range(3):
        box('Valve spoke',(0,0,.645),(1.124,.069,.085),copper,.016,rot=(0,0,pi*i/3))
    drum('Stem',(0,0,.615),.143,.317,bright,sides=8)
    stud(0,0,.798,iron,.092)

def mosaic_lid():
    for x in (-1.213,1.213):
        box('Faded tile',(x,0,.409),(.634,1.731,.171),plum)
        for y in (-.57,0,.57):
            box('Inset tile',(x,y,.492),(.353,.356,.072),bone if y else gold,.039,rot=(0,0,pi/4))
    ring('Gilt perimeter',(0,0,.451),.808,.059,gold,'z')
    def edge(r,a):return (r*cos(a),r*sin(a))
    for j in range(12):
        a,b=2*pi*j/12+.024,2*pi*(j+1)/12-.024
        slab('Ceramic sector',[edge(.242,a),edge(.745,a),edge(.745,(a+b)*.5),edge(.745,b),edge(.242,b)],.43,.166,[gold,viridian,bone,plum][j%4])
    drum('Boss',(0,0,.487),.221,.177,gold,sides=8)
    stud(0,0,.59,plum,.119)

def works_lid():
    for y in (-.521,0,.521):
        box('Strap',(0,y,.393),(3.029,.394,.153),steel,.058)
    for i in range(-3,4):
        for s in (-1,1):
            box('Diagonal tread',(i*.365,.357*s,.502),(.123,.598,.102),brass if i%2 else iron,.023,rot=(0,0,.506*s))
    for s in (-1,1):
        box('Warning strip',(s*1.447,0,.479),(.166,1.469,.118),oxblood)
        for t in (-1,1):
            stud(s*1.447,t*.584,.567,bright)

def crypt_lid():
    slab('Fractured sarcophagus',[(-1.58,-.715),(-1.416,-.872),(-.158,-.855),(.207,-.532),(-.17,-.16),(.119,.132),(-.362,.572),(-.113,.865),(-1.42,.865),(-1.602,.587)],.453,.262,mineral,.041)
    slab('Fractured sarcophagus',[(-.012,-.88),(1.473,-.868),(1.572,-.628),(1.537,.638),(1.32,.862),(.003,.867),(-.226,.587),(.26,.163),(-.012,-.155),(.35,-.546)],.427,.264,slate,.056)
    for s in (-1,1):
        box('Worn border',(s*1.208,0,.625),(.177,1.594,.151),mineral,.041)
        for t in (-1,1):
            box('Corner scroll',(s*1.207,t*.537,.663),(.361,.192,.153),slate)
    ring('Chapel medallion',(0,0,.607),.443,.066,slate,'z')
    box('Relief',(0,0,.692),(1.057,.156,.129),mineral)
    box('Relief',(0,0,.682),(.178,1.29,.138),mineral)
    seam([(-1.417,.74,.584),(-1.048,.225,.584),(-.894,.283,.584),(-.356,.077,.584)],.033,pitch)

def hollow_lid():
    for j in range(-3,4):
        box('Wood stave',(j*.425,0,.412),(.37,1.719,.139),bark if j%3 else moss,.045,rot=(0,.045*j,.033*sin(j)))
    for s in (-1,1):
        box('Tarnished staple',(s*1.157,0,.465),(.143,1.684,.153),patina)
        worn_root([(-1.446*s,.772,.538),(-.998*s,.763,.639),(-.613*s,.429,.579),(-.231*s,.573,.58),(.118*s,.153,.618),(.766*s,-.258,.54),(1.139*s,-.651,.638)],.169,moss if s==1 else bark)
        worn_root([(-1.399*s,-.774,.517),(-1.169*s,-.498,.616),(-.416*s,-.281,.573),(-.116*s,.021,.656),(.357*s,.157,.597),(.621*s,.443,.557)],.133,bark if s==1 else moss)
    for j in range(4):
        drum('Red bracket',(.757+.183*j,.478-.197*j,.646),.159-.024*j,.117,oxblood if j%2 else brass,sides=9)

def make_row(kind,model,trim,body):
    label=['Pantry','Vault','Service room','Inspection','Crypt','Hollow'][kind]
    prefix='%d  %s  •  '%(kind+1,label)
    start=set(bpy.data.objects)
    group(prefix+'opening')
    socket(kind,trim)
    group(prefix+'hinged cover')
    base=empty('PIN • '+label,(0,1.029,.302))
    none=set(bpy.data.objects)
    box('Shutter',(0,.009,.311),(3.33,1.86,.163),body,.078)
    for s in (-1,1):
        drum('Cover barrel',(s*1.006,1.029,.302),.125,.449,steel,'x')
        box('Tongue',(s*1.006,.913,.302),(.363,.305,.154),steel)
        box('Backing iron',(s*.98,-.033,.208),(.157,1.641,.072),iron)
        for t in (-1,1):
            stud(s*.98,t*.673,.154,brass)
    box('Lower brace',(0,.428,.178),(3.061,.132,.086),steel)
    box('Lower brace',(0,-.646,.175),(3.061,.123,.093),trim)
    for s in (-1,1):
        box('Truss',(s*.791,-.091,.139),(1.72,.126,.121),trim if kind<4 else body,.026,rot=(0,0,s*.608))
    model()
    for ob in set(bpy.data.objects)-none:
        ob.parent=base
        ob.location-=base.location
    for frame,angle in enumerate([0,-31,-58,-91]):
        base.rotation_euler.x=radians(angle)
        base.keyframe_insert(data_path='rotation_euler',index=0,frame=kind*4+frame+1)
    group(prefix+'lighting')
    light('Cold key',(-4.203,-3.78,6.392),(0,0,0),461,3.08,(.61,.822,1))
    light('Incandescent',(3.693,-2.16,4.622),(0,0,0),240,2.63,(1,.485,.291))
    light('Rim',(.526,4.881,5.272),(0,0,.23),255,3.26,(.701,.771,1))
    for ob in set(bpy.data.objects)-start:
        if not ob.parent:ob.location.x+=kind*24

for k,params in enumerate([
    (ceramic_lid,grout,pitch),(valve_lid,patina,patina),(mosaic_lid,brass,grout),
    (works_lid,iron,iron),(crypt_lid,slate,grout),(hollow_lid,moss,grout)
]):
    make_row(k,*params)
group('Camera')
tilt=radians(59)
cam=bpy.data.cameras.new('Service aperture • anchor (64,60)')
cam.type='ORTHO'
cam.ortho_scale=5.2
ob=mount(bpy.data.objects.new('Service elevations',cam))
focus=.2+(12*cam.ortho_scale/128)/cos(tilt)
ob.location=(0,-18*cos(tilt),focus+18*sin(tilt))
ob.rotation_euler=(pi/2-tilt,0,0)
sc.camera=ob
for i in range(24):
    ob.location.x=(i//4)*24
    ob.keyframe_insert(data_path='location',index=0,frame=i+1)
sc.frame_set(1)
if stage=='final':
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'hatches.blend'))
for i in (range(24) if stage=='final' else [0,1,2,3,4,8,12,16,20,23]):
    sc.frame_set(i+1)
    suffix='frame-' if stage=='final' else 'preview-'
    sc.render.filepath=str(dest/(suffix+'%02d.png'%i))
    bpy.ops.render.render(write_still=True)
    print('Finished hatches',i,flush=True)
