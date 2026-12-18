"""Reopen the delivered .blend sources, verify keyed mechanics and camera, and save actual measurements."""
import bpy, json, math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path
src=Path(__file__).resolve().parent/'source'
results={}
for mech in ('press','fan','hatches'):
    bpy.ops.wm.open_mainfile(filepath=str(src/mech/(mech+'.blend')),load_ui=False)
    sc=bpy.context.scene
    assert sc.render.engine=='CYCLES' and sc.cycles.device=='CPU'
    assert sc.camera.data.type=='ORTHO' and sc.render.film_transparent
    o={'objects':len(sc.objects),'meshes':sum(o.type=='MESH' for o in sc.objects),
       'frames':sc.frame_end,'resolution':[sc.render.resolution_x,sc.render.resolution_y],
       'camera':sc.camera.data.type,'alpha':sc.render.film_transparent}
    if mech=='hatches':
        pins=sorted([obj for obj in sc.objects if obj.name.startswith('PIN')],key=lambda t:t.location.x)
        assert len(pins)==6
        samples=[]
        for i in range(24):
            sc.frame_set(i+1)
            pin=pins[i//4]
            angle=math.degrees(pin.rotation_euler.x)
            assert abs(angle-[0,-31,-58,-91][i%4])<.001
            uv=world_to_camera_view(sc,sc.camera,Vector(((i//4)*24,0,.2)))
            x,y=uv.x*128,(1-uv.y)*96
            assert abs(x-64)<.001 and abs(y-60)<.001
            samples.append([i,round(angle,3),round(x,3),round(y,3)])
        o['positions']=samples
    else:
        values=[]
        part=next(obj for obj in sc.objects if obj.name.startswith('RAM' if mech=='press' else 'ROTOR'))
        for i in range(1,14):
            sc.frame_set(i)
            values.append(round(part.location.z if mech=='press' else math.degrees(part.rotation_euler.y),4))
        if mech=='fan':assert values==list(range(0,73,6)),values
        if mech=='press':assert values[0]==values[-1] and min(values)==values[5]==values[6] and max(values)-min(values)>1.4
        o['posesWithLoopEndpoint']=values
    results[mech]=o
(src/'validation.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')
print('Source validation passed',results)
