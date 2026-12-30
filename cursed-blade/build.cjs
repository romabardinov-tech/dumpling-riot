const fs=require('node:fs'),path=require('node:path');
const folder=__dirname,out=process.argv[2]||'Cursed-Blade.html';
const read=name=>fs.readFileSync(path.join(folder,name));
const uri=name=>{
  const mime={'.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff':'font/woff','.mp3':'audio/mpeg'}[path.extname(name)];
  if(!mime)throw new Error(name);
  return 'data:'+mime+';base64,'+read(name).toString('base64')
};
let html=read('index.html').toString('utf8')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>\n'+read(name).toString('utf8')+'\n</script>')
  .replace(/media\/[\w.-]+\.(?:png|webp|jpg|mp3|woff)/g,uri);
if(fs.existsSync(path.join(folder,'media/LICENSE.txt')))html=html.replace('</body>',()=>'<script type="text/plain" id="font-licenses">\n'+read('media/LICENSE.txt')+'\n</script>\n</body>');
if(/<script src=/.test(html)) throw new Error('unbundled scripts');
for (const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
fs.writeFileSync(out,html);
console.log(out,Buffer.byteLength(html));
