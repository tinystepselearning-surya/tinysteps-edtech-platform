import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessLiveInventory} from '../scripts/ap-integrated-live-validation.mjs';
const m={mode:'INTEGRATED_CANDIDATE_NO_DEPLOYMENT',hosting:{hosting:{site:'tiny-steps-academy-7a886'}},routes:321,indexable:185,files:[{path:'index.html'},{path:'jee/index.html'},{path:'ap-eapcet/index.html'},{path:'assets/index-12345678.js'}]};
test('live inventory preserves pages and refuses loss of unknown programme content',()=>{
 const r=assessLiveInventory(m,[{path:'/index.html'},{path:'/jee/index.html'},{path:'/neet/index.html'},{path:'/assets/index-98765432.js'}]);
 assert.deepEqual(r.missingNonAssetFiles,['neet/index.html']);assert.deepEqual(r.retiredHashedAssets,['assets/index-98765432.js']);
 assert.deepEqual(r.newFiles,['ap-eapcet/index.html','assets/index-12345678.js']);
});
test('live inventory fails closed on ambiguous target, count and duplicate or traversal paths',()=>{
 assert.throws(()=>assessLiveInventory({...m,hosting:{hosting:{site:'tiny-steps-admissions'}}},[]));
 assert.throws(()=>assessLiveInventory({...m,routes:137},[]));
 assert.throws(()=>assessLiveInventory(m,[{path:'/index.html'},{path:'index.html'}]));
 assert.throws(()=>assessLiveInventory(m,[{path:'/../index.html'}]));
});
