// Optional PNG export. Use Node >= 18 with @napi-rs/canvas installed.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
global.Path2D=Path2D;
global.Poses=require('./poses.js');
const Film=require('./film.js'),B=require('./blade.js');
const names=['rogue','knight','huntress','sorcerer','berserker','wraith','paladin','king','raven'];
const root=path.resolve(process.argv[2]||'flipbooks');
const size={width:384,height:336,pivot:[192,264],scale:1.5};
async function run(){
  const art={};
  for(const name of ['cast','backs','capes'])art[name]=await loadImage(path.join(__dirname,'media',name+'.webp'));
  const {width:w,height:h,pivot:[x,y],scale:z}=size;
  const meta={name:'Проклятый клинок',version:1,cell:size,sourceFacing:'right',mirror:'flip around pivot.x',frames:0,sheets:[]};
  const cell=createCanvas(w,h),ctx=cell.getContext('2d');
  const canvas=createCanvas(w*4,h*3),out=canvas.getContext('2d');
  const problems=[];
  for(const [k,role] of names.entries()){
    fs.mkdirSync(path.join(root,role),{recursive:true});
    for(const side of ['front','back']){
      const back=side==='back';
      for(const [name,[ru,count,time,impact]] of Object.entries(Poses.clips)){
        const rows=Math.ceil(count/4);
        canvas.height=rows*h;
        out.clearRect(0,0,w*4,h*rows);
        const file=role+'/'+side+'-'+name+'.png';
        for(let i=0;i<count;i++){
          ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(x,y);ctx.scale(z,z);
          Film.draw(ctx,art,k,name,i,{back,vertical:back});ctx.restore();
          const pix=ctx.getImageData(0,0,w,h).data;
          let mass=0,border=0;
          for(let offset=3;offset<pix.length;offset+=4)if(pix[offset]>8){
            const index=(offset-3)/4;
            mass++;if(index%w<2||index%w>=w-2||index<2*w||index>=w*(h-2))border++
          }
          if(mass<1300||border>0)problems.push([file,i,mass,border]);
          out.drawImage(cell,i%4*w,Math.floor(i/4)*h);meta.frames++;
        }
        meta.sheets.push({file,role:B.roles[k].name,side,name,action:ru,columns:4,rows,count,
          duration:time,loop:['idle','walk','run'].includes(name),contactIndex:impact??null});
        fs.writeFileSync(path.join(root,file),await canvas.encode('png'))
      }
    }
    console.log(role,meta.frames,problems.length)
  }
  if(problems.length)throw Error('Frame bounds: '+JSON.stringify(problems.slice(0,12)));
  fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
  console.log(meta.sheets.length+' sheets / '+meta.frames+' frames')
}
run().catch(e=>{console.error(e);process.exitCode=1});
