// Local review only: the generated photos are illustrative, not verified campus photographs.
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const names=['academic','wellbeing','sports','character','digital','confidence'];
export function withValuePhotos(extension,dir=join(homedir(),'.tinysteps','sri-raama-value-photos')){
 const available=names.filter(name=>existsSync(join(dir,name+'.webp')));
 return {
  photoCount:available.length,
  async handle(req,res,headers){
   const path=new URL(req.url,'http://127.0.0.1').pathname;
   if(!path.startsWith('/__owner-values/'))return extension.handle(req,res,headers);
   const name=path.slice('/__owner-values/'.length).replace(/\.webp$/,'');
   if(!['GET','HEAD'].includes(req.method)||!available.includes(name)||path!=='/__owner-values/'+name+'.webp'){res.writeHead(404,headers);res.end();return true;}
   try{const bytes=readFileSync(join(dir,name+'.webp'));res.writeHead(200,{...headers,'Content-Type':'image/webp'});res.end(req.method==='HEAD'?undefined:bytes);}catch{res.writeHead(404,headers);res.end();}return true;
  },
  render(html,path){
   let output=extension.render(html,path);
   if(!available.length||!output.includes('sr-values-gallery'))return output;
   output=output.replace(/<div class="sr-value-visual" data-value-photo="([a-z]+)" aria-hidden="true">/g,(tag,name)=>available.includes(name)?tag+'<img src="/__owner-values/'+name+'.webp" width="960" height="540" alt="" loading="lazy" decoding="async">':tag);
   return output.replace('<div class="sr-values-hint">','<p class="sr-illustrative-caption">AI-generated illustrative imagery · Not photographs of Sri Raama students or facilities.</p><div class="sr-values-hint">');
  }
 };
}
