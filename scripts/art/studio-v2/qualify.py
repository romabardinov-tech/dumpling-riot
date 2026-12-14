from studio import *
from PIL import Image
a=concept/'kitchen-A.png'
def segment(a,label,name):
 g={'1':node('CheckpointLoaderSimple',ckpt_name='sam3.1_multiplex_fp16.safetensors'),'2':node('CLIPTextEncode',clip=['1',1],text=label),'3':node('LoadImage',image=upload(a)),'4':node('SAM3_Detect',model=['1',0],image=['3',0],threshold=.22,refine_iterations=2,individual_masks=False,conditioning=['2',0]),'5':node('InvertMask',mask=['4',0]),'6':node('JoinImageWithAlpha',image=['3',0],alpha=['5',0]),'8':node('SaveImage',images=['6',0],filename_prefix='DR-Environment-V2/cutout')}
 out=run(name,folder=root/'06_Props',graph=g,ref=a,label=label)
 im=Image.open(out).convert('RGBA')
 print(name,im.getbbox(),im.getchannel('A').getextrema())
 return im
if __name__=='__main__':
 mask=refs/'hood-mask.png'
 im=segment(a,'range hood','hood')
 if not im.getbbox() or im.getchannel('A').getextrema()!=(0,255):raise RuntimeError('invalid hood alpha')
 im.getchannel('A').save(mask)
 run('hood-restoration',text=kitchen+', battered riveted brass extractor with antique dial',seed=193216,n=22,mask=mask,ref=a)
 depth=root/'10_Blender_Sources'/'source'/'press'/'depth.png'
 if depth.exists():
  run('press-depth',text='orthographic industrial steel and bronze piston press, hydraulic hoses rusty machinery mounted on heavy base, dark background',seed=193217,n=20,w=1152,h=896,mode='depth',control=depth,strength=.82)
 else:print('pending Blender depth')
