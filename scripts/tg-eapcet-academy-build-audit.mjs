import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
const root='apps/tg-eapcet-academy/dist';
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]))).flat();}
const files=await Promise.all((await walk(root)).filter(p=>/\.(html|css|js)$/.test(p)).map(async path=>{const b=await readFile(path);return {path,bytes:b.length,gzipBytes:gzipSync(b).length};}));
const sums=files.reduce((s,f)=>({bytes:s.bytes+f.bytes,gzipBytes:s.gzipBytes+f.gzipBytes}),{bytes:0,gzipBytes:0});
console.log(JSON.stringify({kind:'local build baseline, not field performance',files,...sums},null,2));
