"""Audit production inputs and runtime outputs. No generation or network is required."""
import hashlib
import json
from pathlib import Path
from PIL import Image
from pack import root, runtime, kits, parts

def digest(p):
 return hashlib.sha256(p.read_bytes()).hexdigest()

def inspect(path):
 with Image.open(path) as im:
  im.load()
  alpha=im.getchannel('A').getextrema() if 'A' in im.getbands() else None
  return dict(size=im.size,alpha=alpha,bytes=path.stat().st_size,sha256=digest(path))

def inventory():
 admin=root/'00_Project_Management'
 records={}
 for line in (admin/'generation.jsonl').read_text(encoding='utf-8').splitlines():
  job=json.loads(line)
  if 'sha256' in job:records[job['name']]=job
 files=[p for d in ('01_References','02_Concept_Art','04_Textures','05_Architecture','06_Props')
        for p in (root/d).glob('*.png')]
 files.extend((root/'10_Blender_Sources').rglob('depth.png'))
 png={p.stem:p for p in files}
 lookup={'dr2-'+digest(p)[:16]+'.png':p.relative_to(root).as_posix() for p in files}
 sources={}
 inputs={}
 for name,row in sorted(records.items()):
  f=png[name]
  if digest(f)!=row['sha256']:raise ValueError('changed original '+name)
  graph=json.loads((root/'03_ComfyUI_Workflows'/(name+'.json')).read_text())
  for n in graph.values():
   if n['class_type']=='LoadImage':
    key=n['inputs']['image']
    inputs[key]=lookup[key]
  sources[name]=dict(source=f.relative_to(root).as_posix(),seed=row['params'].get('seed'),seconds=row['seconds'],
                     peak_vram=row['peak_vram'],peak_ram=row['peak_ram'],sha256=row['sha256'])
 atlas={}
 special={'fan':((1152,672),12,12),'press':((1152,672),12,6),'hatches':((512,576),24,None),'wings':((1024,768),12,None)}
 for name in kits+list(special):
  file=runtime/(name+'.webp')
  meta=inspect(file)
  size,cells,rate=special.get(name,((1152,1536),5,None))
  if meta['size']!=size:raise ValueError(file)
  if not name.startswith('room-') and meta['alpha']!=(0,255):raise ValueError('alpha '+name)
  if name in kits:
   refs=[name+'-A',name+'-B',name+'-floor']
   if not name.startswith('room-'):refs.append(name+'-wear')
   if name=='basement':refs.append('basement-patina')
  elif name=='wings':refs=parts
  else:refs=['10_Blender_Sources/source/'+name+'/']
  if name in kits or name=='wings':
   for k in refs:
    if k not in sources:raise KeyError(k)
  atlas[name]=dict(**meta,inputs=refs,cells=cells,fps=rate)
 return dict(models=json.loads((admin/'verified-models.json').read_text()),loadImages=inputs,
  originals=sources,atlases=atlas,regions=dict(floor=[0,0,768,768],vista=[768,0,384,384],
  wearOrBay=[768,384,384,384],elevationA=[0,768,1152,384],elevationB=[0,1152,1152,384]))
if __name__=='__main__':
 result=inventory()
 Path('inventory.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
 print(len(result['originals']),'originals',len(result['loadImages']),'input aliases',
       len(result['atlases']),'sheets',sum(v['bytes'] for v in result['atlases'].values()),'bytes')
