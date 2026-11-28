import test from 'node:test';import assert from 'node:assert/strict';
import {reviewRoutes,reviewRouteFile,resolveReviewRoute,routeFor} from '../packages/academy/site/review-routes.ts';
test('exact route set includes seven benchmark pages and working resource routes',()=>{assert.equal(reviewRoutes.length,189);assert.equal(new Set(reviewRoutes.map(r=>r.path)).size,189);for(const r of reviewRoutes){assert.deepEqual(resolveReviewRoute(r.path),r);assert.deepEqual(routeFor(r.id),r);assert.ok(reviewRouteFile(r.path).endsWith('index.html'));}assert.equal(resolveReviewRoute('/jee').id,'jee');assert.equal(resolveReviewRoute('/unknown'),undefined);assert.throws(()=>reviewRouteFile('/unknown/'));});

