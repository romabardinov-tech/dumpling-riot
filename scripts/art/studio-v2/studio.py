from pathlib import Path
import urllib.request as web, urllib.parse as parse, json, time, uuid, traceback, sys, hashlib
import os
from ipaddress import ip_address
root=Path(os.environ['DR_STUDIO'])
wf=root/'03_ComfyUI_Workflows'
refs=root/'01_References'
concept=root/'02_Concept_Art'
def api(route,data=None,headers=None):
 base=os.environ['DR_COMFY_URL'].rstrip('/')+'/'
 endpoint=parse.urlsplit(base)
 if endpoint.scheme!='http' or endpoint.username or not ip_address(endpoint.hostname).is_loopback:
  raise ValueError('DR_COMFY_URL must name a local HTTP server on a loopback IP')
 if type(data)==dict:
  data=json.dumps(data).encode();headers={'Content-Type':'application/json'}
 try:
  with web.urlopen(web.Request(base+route,data,headers or {}),timeout=50) as r:
   return r.read() if route.startswith('view?') else json.load(r)
 except web.HTTPError as ex:
  raise RuntimeError(ex.read()[:900])
def upload(p):
 b=p.read_bytes()
 filename='dr2-'+hashlib.sha256(b).hexdigest()[:16]+p.suffix
 token=uuid.uuid4().hex
 h='--'+token+'\r\nContent-Disposition: form-data; name="image"; filename="'+filename+'"\r\nContent-Type: image/png\r\n\r\n'
 f=api('upload/image',h.encode()+b+('\r\n--'+token+'--\r\n').encode(),{'Content-Type':'multipart/form-data; boundary='+token})
 return f['name']
def node(t,**kw):return {'class_type':t,'inputs':kw}
style=' handpainted 2.5D horror game environment art, gouache and ink, beautiful intricate painterly details, rugged chipped materials, clear bold shapes, deep blue green shadows, warm rust highlights from upper left, atmospheric perspective, restrained lighting, illustration'
negative='person, people, letters, text, typography, numbers, watermark, UI, cartoon, simple, white border, collage, frame, split screen, low quality, blur, logo, extreme contrast, fisheye, tilted, busy, duplicate, flat vector, photograph'
def build(text,seed,w=1152,h=768,n=25,ref=None,ip=None,mode=None,control=None,denoise=1,mask=None,weight=.62,strength=.62):
 g={'1':node('CheckpointLoaderSimple',ckpt_name='sd_xl_base_1.0.safetensors'),'2':node('CLIPTextEncode',clip=['1',1],text=text+','+style),'3':node('CLIPTextEncode',clip=['1',1],text=negative),'4':node('EmptyLatentImage',width=w,height=h,batch_size=1)}
 model=['1',0];pos=['2',0];neg=['3',0];latent=['4',0]
 images={}
 def image(p):
  if p not in images:
   k=str(40+len(images)); g[k]=node('LoadImage',image=upload(p));images[p]=[k,0]
  return images[p]
 if denoise<1 or mask:
  g.pop('4')
  if mask:
   g['18']=node('ImageToMask',image=image(mask),channel='red')
   g['4']=node('VAEEncodeForInpaint',pixels=image(ref),mask=['18',0],vae=['1',2],grow_mask_by=6)
  else:g['4']=node('VAEEncode',pixels=image(ref),vae=['1',2])
 if ip:
  g['10']=node('IPAdapterModelLoader',ipadapter_file='ip-adapter-plus_sdxl_vit-h.safetensors')
  g['11']=node('CLIPVisionLoader',clip_name='CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors')
  g['12']=node('IPAdapterAdvanced',model=model,ipadapter=['10',0],image=image(ref),clip_vision=['11',0],weight=weight,weight_type=ip,combine_embeds='concat',start_at=0,end_at=.83,embeds_scaling='V only')
  model=['12',0]
 if mode:
  g['13']=node('ControlNetLoader',control_net_name='xinsir_union_sdxl.safetensors')
  g['14']=node('SetUnionControlNetType',control_net=['13',0],type=mode if mode!='canny' else 'canny/lineart/anime_lineart/mlsd')
  source=image(control or ref)
  if mode=='canny':
   g['15']=node('Canny',image=source,low_threshold=.25,high_threshold=.58);source=['15',0]
  g['16']=node('ControlNetApplyAdvanced',positive=pos,negative=neg,control_net=['14',0],image=source,strength=strength,start_percent=0,end_percent=.74,vae=['1',2])
  pos=['16',0];neg=['16',1]
 g['5']=node('KSampler',model=model,positive=pos,negative=neg,latent_image=latent,steps=n,cfg=6.2,sampler_name='dpmpp_2m',scheduler='karras',denoise=denoise,seed=seed)
 g['6']=node('VAEDecode',samples=['5',0],vae=['1',2])
 if mask:g['7']=node('ImageCompositeMasked',destination=image(ref),source=['6',0],mask=['18',0],x=0,y=0,resize_source=False)
 g['8']=node('SaveImage',images=['7' if mask else '6',0],filename_prefix='DR-Environment-V2/environment')
 return g
def run(name,folder=concept,graph=None,**params):
 output=folder/(name+'.png')
 if output.exists():print('cached',output);return output
 while any(api('queue').get(k) for k in ['queue_running','queue_pending']):time.sleep(6)
 g=graph or build(**params);(wf/(name+'.json')).write_text(json.dumps(g,indent=2))
 start=time.monotonic();rec=dict(name=name,prompt_id=None,params=params,peak_vram=0,peak_ram=0)
 try:
  id=api('prompt',dict(prompt=g,client_id='DumplingRiotEnvironmentV2'))['prompt_id'];rec['prompt_id']=id;print('submitted',id,name,flush=True)
  while True:
   time.sleep(2);h=api('history/'+id)
   if id in h:break
   if time.monotonic()-start>1200:raise RuntimeError('timeout '+id)
   s=api('system_stats');v=s['devices'][0];r=s['system']
   rec['peak_vram']=max(rec['peak_vram'],v['vram_total']-v['vram_free'])
   rec['peak_ram']=max(rec['peak_ram'],r['ram_total']-r['ram_free'])
  e=h[id]
  if not e['status']['completed']:
   err=next((x[1] for x in e['status']['messages'] if x[0]=='execution_error'),{})
   raise RuntimeError(str((err.get('node_type'),err.get('exception_message'),err.get('traceback',[])[-2:]))[:1200])
  im=e['outputs']['8']['images'][0]
  b=api('view?'+parse.urlencode(im));assert b.startswith(b'\x89PNG')
  output.write_bytes(b);rec.update(image=im,sha256=hashlib.sha256(b).hexdigest())
  return output
 except Exception as e:rec['error']=str(e);raise
 finally:
  rec['seconds']=round(time.monotonic()-start,2)
  with (root/'00_Project_Management'/'generation.jsonl').open('a') as f:f.write(json.dumps(rec,default=str)+'\n')
  print(name,rec['seconds'],rec['peak_vram'],rec.get('error','ok'),flush=True)
kitchen='flat frontal elevation of a derelict gothic industrial kitchen wall, cutaway side scroller set, centered copper bank of riveted bread ovens with blazing amber furnace mouths below soot stained vent hoods, blue glazed rectangular ceramic walls, tarnished metal sinks, ghostly distant scullery, tarnished steam pipes, cookware on iron rails, straight-on symmetrical horizontal architectural facade, little floor'
if __name__=='__main__':
 a=run('kitchen-A',text=kitchen,seed=193210,w=1344,h=768,n=26)
 b=run('kitchen-B',text=kitchen.replace('blazing amber furnace mouths','an iron elevated manifold and six round gauges'),seed=193211,n=21,ref=a,denoise=.61)
 for i,opts in enumerate([dict(mode='canny'),dict(ip='style transfer'),dict(ip='composition'),dict(mode='canny',ip='style transfer')]):
  try:run(['test-canny','test-style','test-composition','test-combined'][i],text=kitchen.replace('copper','oxidized green'),seed=193212+i,w=1024,h=576,n=16,ref=a,**opts)
  except Exception as e:print(e,flush=True)
