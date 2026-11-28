import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
export function sizeMetrics(content){return {bytes:Buffer.byteLength(content),gzipBytes:gzipSync(content).length};}
export function normalizedText(text){return text.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();}
export function textFingerprint(text){return createHash('sha256').update(normalizedText(text)).digest('hex');}
export function exactDuplicates(rows){const groups=new Map();for(const r of rows){if(!r.fingerprint)continue;const list=groups.get(r.fingerprint)||[];list.push(r.path);groups.set(r.fingerprint,list);}return [...groups.values()].filter(x=>x.length>1);}
function shingles(text){const words=normalizedText(text).match(/[\p{L}\p{N}]+/gu)||[];return new Set(words.slice(0,-2).map((_,i)=>words.slice(i,i+3).join(' ')));}
export function similarPairs(rows,threshold=.8){const entries=rows.map(r=>({path:r.path,shingles:shingles(r.text)}));const pairs=[];for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){const a=entries[i],b=entries[j];if(a.shingles.size<30||b.shingles.size<30)continue;let intersection=0;for(const s of a.shingles)if(b.shingles.has(s))intersection++;const ratio=intersection/(a.shingles.size+b.shingles.size-intersection);if(ratio>=threshold)pairs.push({a:a.path,b:b.path,similarity:Math.round(ratio*1000)/1000});}return pairs.sort((a,b)=>b.similarity-a.similarity||a.a.localeCompare(b.a));}
