// Local review only: the generated photos are illustrative, not verified campus photographs.
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const names=['academic','wellbeing','sports','character','digital','confidence'];
const repositoryDir=new URL('../../scripts/admissions-media/sri-raama-values/',import.meta.url);
const repositoryFiles={"academic":"01-academic-excellence.webp","wellbeing":"02-mental-wellbeing.webp","sports":"03-physical-development.webp","character":"04-values-and-character.webp","digital":"05-digital-classrooms.webp","confidence":"06-personal-development.webp"};
export function withValuePhotos(extension,dir){
 const localDir=dir??join(homedir(),'.tinysteps','sri-raama-value-photos');
 const files=new Map();
 for(const name of names){
  const local=join(localDir,name+'.webp');
  const bundled=new URL(repositoryFiles[name],repositoryDir);
  if(dir===undefined&&existsSync(bundled))files.set(name,bundled);
  else if(existsSync(local))files.set(name,local);
 }
 const available=[...files.keys()];
 return {
  photoCount:available.length,
  async handle(req,res,headers){
   const path=new URL(req.url,'http://127.0.0.1').pathname;
   if(!path.startsWith('/__owner-values/'))return extension.handle(req,res,headers);
   const name=path.slice('/__owner-values/'.length).replace(/\.webp$/,'');
   if(!['GET','HEAD'].includes(req.method)||!available.includes(name)||path!=='/__owner-values/'+name+'.webp'){res.writeHead(404,headers);res.end();return true;}
   try{const bytes=readFileSync(files.get(name));res.writeHead(200,{...headers,'Content-Type':'image/webp'});res.end(req.method==='HEAD'?undefined:bytes);}catch{res.writeHead(404,headers);res.end();}return true;
  },
  render(html,path){
   let output=extension.render(html,path);
   if(!available.length||!output.includes('sr-values-gallery'))return output;
   output=output.replace(/<div class="sr-value-visual" data-value-photo="([a-z]+)" aria-hidden="true">/g,(tag,name)=>available.includes(name)?tag+'<img src="/__owner-values/'+name+'.webp" width="960" height="540" alt="" loading="lazy" decoding="async">':tag);
   return output.replace('<div class="sr-values-hint">','<p class="sr-illustrative-caption">AI-generated illustrative imagery · Not photographs of Sri Raama students or facilities.</p><div class="sr-values-hint">');
  }
 };
}
