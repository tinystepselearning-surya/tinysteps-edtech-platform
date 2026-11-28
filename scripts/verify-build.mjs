import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const name of ['academy','admissions']){
  const dir=new URL('../apps/'+name+'/dist/',import.meta.url);
  const html=readFileSync(new URL('index.html',dir),'utf8');
  assert.match(html,/noindex,nofollow/);
  assert.match(html,/Development preview/);
  assert.match(readFileSync(new URL('robots.txt',dir),'utf8'),/Disallow: \//);
  assert.doesNotMatch(html,/tinysteps-react-v1|sri-rama-digital-demo/);
  console.log(name+': preview build checks PASS');
}
