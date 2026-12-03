import assert from 'node:assert/strict';
// Keep supplemental sections outside React-owned DOM, but directly reachable by keyboard.
const allowed=new Set(['academy-programme-priority-start','academy-subject-priority-start','academy-agriculture-priority-start','academy-stem-priority-start']);
const check=id=>assert.ok(allowed.has(id),'Unknown priority target');
export const priorityAccessCss='.academy-shell-fixed .academy-priority-skip{position:absolute;inset-block-start:8px;inset-inline-start:12px;z-index:3;max-width:calc(100% - 24px);box-sizing:border-box;padding:10px 16px;min-height:44px;display:flex;align-items:center;background:#fff;color:#10283f;border:2px solid #07528d;border-radius:8px;font:700 1rem/1.3 system-ui,sans-serif;text-decoration:underline;transform:translateY(-200%)}.academy-shell-fixed .academy-priority-skip:focus{transform:none;outline:3px solid #7ce5f5;outline-offset:2px}[id^="academy-"][id$="-priority-start"]{scroll-margin-top:220px}[id^="academy-"][id$="-priority-start"]:focus{outline:2px solid #18549b;outline-offset:3px}.academy-priority-recovery{max-width:1140px;margin:1rem auto;padding:1rem;background:#f5f9fc;color:#19334e}.academy-priority-recovery a{color:#18549b;text-decoration:underline}';
export function attachPriorityAccess(html,id){
 check(id);assert.equal(html.split('id="'+id+'"').length,2,'Missing or duplicated priority target');
 const anchor='Skip to main content</a>';assert.equal(html.split(anchor).length,2,'Missing global skip anchor');assert.ok(!html.includes('class="academy-priority-skip"'));
 return html.replace(anchor,()=>anchor+'<a class="academy-priority-skip" href="#'+id+'">Skip to learning guidance</a>');
}
export function enrichPriorityAccessRouter(source,paths){
 for(const [path,id] of Object.entries(paths)){assert.match(path,/^\/(?:[a-z0-9-]+\/)*$/);check(id);}
 const anchor='    syncSubjectView(path);';assert.equal(source.split(anchor).length,2);
 const before='  function syncCourseView(path){';assert.equal(source.split(before).length,2);
 const code=`  const priorityAccessPaths=${JSON.stringify(paths)};
  function syncPriorityAccess(path){
    const header=shell();if(!header)return;
    let shortcut=header.querySelector('.academy-priority-skip');const id=priorityAccessPaths[path];
    if(!id){shortcut?.remove();return;}
    if(!shortcut){shortcut=document.createElement('a');shortcut.className='academy-priority-skip';shortcut.textContent='Skip to learning guidance';header.querySelector('.academy-global-skip').after(shortcut);}
    shortcut.href='#'+id;
  }
  document.addEventListener('click',event=>{
    const link=event.target instanceof Element?event.target.closest('.academy-priority-skip'):null;
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const target=document.getElementById(priorityAccessPaths[location.pathname]);
    if(!target){const retry=document.querySelector('[data-priority-failure] a');if(retry){event.preventDefault();retry.focus();}return;}
    event.preventDefault();target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
  },true);
`;
 return source.replace(before,()=>code+before).replace(anchor,()=>anchor+'\n    syncPriorityAccess(path);');
}
