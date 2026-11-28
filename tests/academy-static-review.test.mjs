import test from 'node:test';import assert from 'node:assert/strict';
import {reviewRoutes} from '../packages/academy/site/review-routes.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
test('static review includes all chapter and subject routes, excludes session state and internal tools',()=>{assert.equal(reviewRoutes.filter(r=>isStaticReviewRoute(r.id)).length,132);assert.ok(reviewRoutes.filter(r=>r.id.startsWith('chapter-')||r.id.startsWith('subject-')).every(r=>isStaticReviewRoute(r.id)));for(const id of ['practice','test-centre','performance','academic','content','daily-practice','learn','coverage','question-bank'])assert.equal(isStaticReviewRoute(id),false);assert.equal(isStaticReviewRoute('revision'),true);});
