// Real browser geometry, not just a computed CSS property.
import assert from 'node:assert/strict';
export async function verifyStickyHeader(page,selector,label){
 const header=page.locator(selector);
 assert.equal(await header.count(),1,label+' single header');
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 const initial=await header.evaluate(e=>({top:e.getBoundingClientRect().top,height:e.getBoundingClientRect().height,position:getComputedStyle(e).position,max:document.scrollingElement.scrollHeight-innerHeight}));
 assert.equal(initial.position,'sticky',label);
 assert.ok(Math.abs(initial.top)<=2&&initial.height>0,label+' initial header geometry '+JSON.stringify(initial));
 assert.ok(initial.max>=120,label+' test requires scrollable document');
 for(const y of [Math.min(400,initial.max),Math.min(1000,initial.max),Math.min(160,initial.max)]){
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y);
  await page.waitForFunction(y=>Math.abs(window.scrollY-y)<=2,y);
  const state=await header.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+Math.min(20,r.height/2);return {top:r.top,bottom:r.bottom,height:r.height,visible:e.contains(document.elementFromPoint(x,y)),scroll:window.scrollY};});
  assert.ok(Math.abs(state.top)<=2&&state.bottom>0&&state.visible&&state.scroll>0,label+' sticky after scroll '+JSON.stringify(state));
 }
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
}
