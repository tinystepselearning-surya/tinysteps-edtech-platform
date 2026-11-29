import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyAuditSnapshot} from '../packages/academy/advanced/release-audit.mjs';
test('release audit evidence remains consistent with exact draft inventory and fail-closed publication gate',()=>assert.deepEqual(verifyAuditSnapshot(),{decision:'NO-GO',objectives:241,unlinked:13,questions:192,numericMatches:90,previewRoutes:326}));
