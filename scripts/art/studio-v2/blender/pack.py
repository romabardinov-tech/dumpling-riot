"""Assemble and verify Blender PNG renders. No source pixels are procedurally painted."""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
from hashlib import sha256
import sys,json

home=Path(__file__).resolve().parent
runtime=home/'runtime'
runtime.mkdir(exist_ok=True)
def digest(p):
    return sha256(p.read_bytes()).hexdigest()
def pack(asset):
    src=home/'source'/asset
    hatch=asset=='hatches'
    w,h,rows=(128,96,6) if hatch else (288,224,3)
    pivot=[64,60] if hatch else [144,216]
    fps={'press':6,'fan':12,'hatches':None}[asset]
    count=rows*4
    sheet=Image.new('RGBA',(4*w,rows*h))
    images=[]
    boxes=[]
    hashes=[]
    for f in range(count):
        ref=src/('frame-%02d.png'%f)
        im=Image.open(ref)
        assert im.size==(2*w,2*h) and im.mode=='RGBA',ref
        pix=im.resize((w,h),Image.Resampling.LANCZOS)
        bbox=pix.getbbox()
        assert bbox[0]>0 and bbox[1]>0 and bbox[2]<w and bbox[3]<h,(ref,bbox)
        boxes.append(bbox)
        hashes.append(digest(ref))
        images.append(pix)
        sheet.paste(pix,(f%4*w,f//4*h))
    frames=[sha256(i.tobytes()).hexdigest() for i in images]
    if not hatch:
        assert len(set(boxes))==1,boxes
        assert len(set(frames))==(11 if asset=='press' else 12),frames
        if asset=='press':assert frames[5]==frames[6]
        # Derive a ControlNet line guide from actual Z and RGB discontinuities.
        depth=Image.open(src/'depth-final.png').convert('L')
        shapes=np.array(depth.filter(ImageFilter.FIND_EDGES)).astype(float)
        pigment=np.array(Image.open(src/'frame-00.png').convert('L').filter(ImageFilter.GaussianBlur(1.15)).filter(ImageFilter.FIND_EDGES)).astype(float)
        edges=np.clip((np.maximum(shapes*2.35,pigment*.74)-5)*4,0,255)
        Image.fromarray(edges.astype('uint8')).filter(ImageFilter.MaxFilter(3)).save(src/'contour.png')
        ms=[round((f+1)*1000/fps)-round(f*1000/fps) for f in range(count)]
        images[0].save(src/'motion.webp',save_all=True,append_images=images[1:],duration=ms,loop=0,quality=91,method=6)
    else:
        assert len(set(frames))==count
        sequence=[0,1,2,3,3,3,2,1]
        previews=[]
        for i in sequence:
            frame=Image.new('RGBA',(w*3,h*2))
            for r in range(6):
                frame.paste(images[r*4+i],(r%3*w,r//3*h))
            previews.append(frame)
        previews[0].save(src/'motion.webp',save_all=True,append_images=previews[1:],duration=185,loop=0,quality=94,method=6)
    sheet.save(src/'atlas.png')
    out=runtime/(asset+'.webp')
    sheet.save(out,quality=93,method=6)
    copy=Image.open(out).convert('RGBA')
    assert copy.size==sheet.size and copy.getchannel('A').tobytes()==sheet.getchannel('A').tobytes()
    masks=np.array(copy)[:,:,3]>200
    loss=np.abs(np.array(copy,dtype=float)[:,:,:3][masks]-np.array(sheet,dtype=float)[:,:,:3][masks])
    quality_error=float(loss.mean())
    assert quality_error<7.5,quality_error
    manifest={'asset':asset,'format':'WebP RGBA','source':'source/'+asset+'/'+asset+'.blend','runtime':'runtime/'+out.name,
              'columns':4,'rows':rows,'tile':[w,h],'dimensions':list(sheet.size),'anchor':pivot,
              'frames':4 if hatch else 12,'fps':fps,'sourcePng':'source/'+asset+'/frame-%02d.png',
              'bounds':boxes,'rgbaBytes':sheet.width*sheet.height*4,'bytes':out.stat().st_size,
              'sha256':digest(out),'sourcesSha256':hashes,'uniqueFrames':len(set(frames)),
              'meanOpaqueRGBError':round(quality_error,3),'alphaExact':True}
    (src/'verified.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    print(asset,manifest['dimensions'],manifest['bytes'],'bytes, opaque RGB mean error',round(quality_error,2),'unique',manifest['uniqueFrames'],'box',boxes[0])
for arg in sys.argv[1:]:
    pack(arg)
