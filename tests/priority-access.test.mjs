import test from 'node:test';
import assert from 'node:assert/strict';
import {attachPriorityAccess,enrichPriorityAccessRouter} from '../packages/academy/site/priority-access.mjs';
test('Priority shortcut is direct, unique and tied to a real focusable section',()=>{
 const html='<header><a>Skip to main content</a></header><section id="academy-subject-priority-start" tabindex="-1"></section>';
 const next=attachPriorityAccess(html,'academy-subject-priority-start');assert.match(next,/href="#academy-subject-priority-start">Skip to learning guidance/);
 assert.throws(()=>attachPriorityAccess(next,'academy-subject-priority-start'));assert.throws(()=>attachPriorityAccess(html,'academy-stem-priority-start'));
 const router=enrichPriorityAccessRouter('  function syncCourseView(path){\n    syncSubjectView(path);\n  }',{'/jee/':'academy-subject-priority-start'});
 assert.match(router,/syncPriorityAccess\(path\)/);assert.throws(()=>enrichPriorityAccessRouter('',{'/jee/':'bad'}));
});
