"""Production atlas assembly. Sources are real SDXL elevations, material scans and masks."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps,ImageEnhance,ImageFilter,ImageStat
from produce import places,rooms
from studio import concept,root
import os
runtime=Path(os.environ.get('DR_RUNTIME',root/'13_Game_Integration'/'environment-v2'))
kits=[*places]+['room-'+k for k in rooms]
# Fractional bounds of the crest and the sill in painted elevations.
cuts={'kitchen':(.18,.84),'basement':(.04,.77),'foodcourt':(.17,.88),'slaughter':(.11,.94),
      'forest':(.10,.86),'cemetery':(.09,.84),'ash':(.14,.90),'circuit':(.1,.83),
      'mirror':(.08,.86),'heart':(.06,.91),'room-kitchen':(.04,.84)}
tints={'kitchen':(72,79,73),'foodcourt':(87,65,75),'slaughter':(72,60,55),'cemetery':(65,69,67),
 'forest':(54,65,51),'basement':(53,70,72),'ash':(70,54,51),'circuit':(42,65,73),'mirror':(64,58,86),'heart':(80,45,57)}
def wrap(a):
 # Find a minimum squared-error cut through the overlapping border of a scan.
 h,w=a.shape[:2]; band=w//7
 err=((a[:,:band].astype(float)-a[:,-band:])**2).sum(2)
 cost=err[0];back=[]
 for row in err[1:]:
  opts=np.stack((np.r_[1e12,cost[:-1]],cost,np.r_[cost[1:],1e12]))
  back.append(opts.argmin(0)-1);cost=row+opts.min(0)
 seam=[int(cost.argmin())]
 for prev in reversed(back):seam.append(seam[-1]+prev[seam[-1]])
 weight=np.clip((np.arange(band)-np.array(seam[::-1])[:,None])/8+.5,0,1)[:,:,None]
 a=a.copy();a[:,:band]=(weight*a[:,:band]+(1-weight)*a[:,-band:]).astype(np.uint8)
 return a[:,:-band]
def ground(path,key):
 src=Image.open(path).convert('RGB')
 a=wrap(np.asarray(src));a=wrap(a.transpose(1,0,2)).transpose(1,0,2)
 img=Image.fromarray(a).resize((768,768),Image.Resampling.LANCZOS)
 avg=ImageStat.Stat(img);mean=np.array(avg.mean);contrast=np.mean(avg.stddev)
 target=mean*72/max(1,np.mean(mean))*.47+np.array(tints[key])*.53
 gain=min(1.05,16.0/max(1,contrast))
 arr=(np.asarray(img)-mean)*gain+target
 return Image.fromarray(arr.clip(15,159).astype(np.uint8))
def grade(src,luma,cap):
 a=np.array(src,dtype=float);m=np.mean(a)
 # Retain ink and edge texture while limiting bloom on light sources.
 return Image.fromarray(np.clip(a*min(1.34,luma/max(1,m)),0,cap).astype(np.uint8))
def read(p):return Image.open(p).convert('RGB')
def fit(im,sz):return ImageOps.fit(im,sz,Image.Resampling.LANCZOS)
def inlay(key):
 # Fade a painted material along the scan's own damaged edges so its shape
 # never resembles a raised sprite or an interaction marker.
 path=root/'04_Textures'/(key+'-wear.png')
 if not path.exists():raise FileNotFoundError(path)
 src=read(path).resize((384,384),Image.Resampling.LANCZOS)
 if key=='basement':
  # Mineral deposits should read as stains underneath the slab joints.
  slabs=read(root/'04_Textures'/'basement-patina.png').resize((384,384),Image.Resampling.LANCZOS)
  src=Image.blend(slabs,ImageEnhance.Color(src).enhance(.44),.24)
 px=np.array(src,dtype=float);lum=px.mean(2)
 avg=lum.mean()
 px=(px-px.mean((0,1)))*min(1.0,18/max(1,lum.std()))+px.mean((0,1))*(65/max(1,avg))
 im=Image.fromarray(px.clip(12,172).astype(np.uint8))
 relief=np.asarray(src.convert('L').filter(ImageFilter.GaussianBlur(6)),dtype=float)
 # Only the support mask uses a distance falloff. All visible pigment is SDXL.
 y,x=np.mgrid[-1:1:384j,-1:1:384j]
 d=1-np.hypot(x,y)
 tooth=(relief-lum.mean())/max(8,lum.std())
 weight=np.minimum(d*5,d*3.4-.62+tooth*.48)
 im.putalpha(Image.fromarray((weight.clip(0,1)*227).astype('uint8')))
 return im
def build(id):
 key=id.removeprefix('room-')
 A=concept/(id+'-A.png')
 B=concept/(id+'-B.png')
 floor=root/'04_Textures'/(id+'-floor.png')
 if not all(p.is_file() for p in (A,B,floor)):raise FileNotFoundError(id)
 a=read(A);b=read(B)
 out=Image.new('RGBA',(1152,1536))
 out.paste(ground(floor,key))
 # Recessed backdrop, sampled at a smaller scale below the ceiling.
 # Work from the interior of the painting so letterbox pixels cannot enter the atlas.
 view=a.crop((26,31,a.width-26,a.height-41))
 wide=wrap(np.asarray(view));wide=wrap(wide.transpose(1,0,2)).transpose(1,0,2)
 far=grade(Image.fromarray(wide).resize((384,384),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.62)),46,121)
 far.save(root/'07_Backgrounds'/(id+'.png'))
 out.paste(far,(768,0))
 overlay=inlay(key) if not id.startswith('room-') else None
 if overlay:out.paste(overlay,(768,384))
 elif id.startswith('room-'):
  # Use a second close crop of the wall to articulate the chamber's central bay.
  out.paste(grade(fit(b,(384,384)),84,199),(768,384))
 bounds=cuts.get(id,(.06,.84))
 for i,src in enumerate([a,b]):
  lo,hi=bounds if i==0 else (.07,.89)
  crop=src.crop((8,int(lo*src.height),src.width-8,int(hi*src.height)))
  front=grade(crop.resize((1152,384),Image.Resampling.LANCZOS),77 if i==0 else 69,215)
  if key in ['forest','cemetery','heart','mirror'] and not id.startswith('room-'):
   # Preserve a breathable skyline, without an opaque rectangular border.
   y,x=np.mgrid[0:384,0:1152]
   m=np.minimum(np.minimum(x,1151-x)/145,y/115)
   edge=np.asarray(front.convert('L').filter(ImageFilter.GaussianBlur(4)),dtype=float)
   front.putalpha(Image.fromarray(np.uint8(255*np.minimum(m*1.65,m+.42-edge/201).clip(0,1))))
  out.paste(front,(0,768+i*384))
 out.save(root/'12_Atlases'/(id+'.png'))
 dst=runtime/(id+'.webp')
 out.save(dst,quality=84,method=6)
 print(id,dst.stat().st_size,flush=True)
parts=['copper','pump','stall','tower','object-cemetery','object-forest','object-ash',
       'object-circuit','object-mirror','object-heart','object-cemetery-b','object-forest-b']
def wings():
 out=Image.new('RGBA',(1024,768))
 for i,name in enumerate(parts):
  im=Image.open(root/'06_Props'/(name+'.png')).convert('RGBA')
  # Remove the disjoint top of the transformer. Keep the cabinet and grounded cables.
  if name=='object-circuit':im=im.crop((0,407,im.width,im.height))
  alpha=im.getchannel('A').point(lambda a:0 if a<24 else a)
  im.putalpha(alpha)
  if name in ('object-mirror','object-cemetery-b','object-circuit','object-forest','object-forest-b'):
   # Remove small unconnected islands while retaining the original soft edge on the silhouette.
   support=alpha.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(15))
   im.putalpha(Image.fromarray(np.minimum(np.asarray(alpha),np.asarray(support))))
  im=im.crop(im.getbbox())
  im.thumbnail((248,248),Image.Resampling.LANCZOS)
  arr=np.array(im)
  arr[:,:,:3]=np.clip(arr[:,:,:3]*.87,0,191).astype(np.uint8)
  if 'forest' in name:
   y,x=np.mgrid[:im.height,:im.width]
   fade=np.minimum(y/55,np.minimum(x,im.width-1-x)/17).clip(0,1)
   arr[:,:,3]=(arr[:,:,3]*fade).astype('uint8')
  im=Image.fromarray(arr)
  im.save(root/'08_Foregrounds'/(name+'.png'))
  out.paste(im,(i%4*256+(256-im.width)//2,i//4*256+252-im.height))
 out.save(root/'12_Atlases'/'wings.png')
 out.save(runtime/'wings.webp',quality=87,method=6)
if __name__=='__main__':
 runtime.mkdir(parents=True,exist_ok=True)
 for name in kits:build(name)
 wings()
