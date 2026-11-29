// P04.1 read-only design projection. Not an authorization engine or a Firestore binding.
import {readFileSync} from 'node:fs';
import {roleDefinitions, commandMatrix} from './staff-role-policy.mjs';
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const freeze = x => { if (x && typeof x === 'object') { for (const v of Object.values(x)) freeze(v); Object.freeze(x); } return x; };
const need = (ok, message) => { if (!ok) throw new Error(message); };
const architecture = '../../docs/architecture/';
const crosswalk = read(architecture+'EDX_ADMISSIONS_A05_G1_OS_RECORD_CROSSWALK.json');
const relationships = read(architecture+'EDX_ADMISSIONS_A05_G1E_RELATIONSHIP_MANIFEST.json');
const bootstrap = read('../../infrastructure/admissions/production/owner-bootstrap-binding.proposed.json');
export const sourcePin = freeze({
  admissionsCommit:'e633869cd7dd217980135127c8155c55a47b508c',
  osCommit:'a0bc68125036110a1f07513c313e256e05a5cd4c',
  osProgrammeBlob:'9bf75212f05db01135a7d7c4c3792915dc7f05c4',
  registryManifestBlob:'7f0464dfb6b79a22ddfa43d412081b13930f04c3',
  blueprintBlob:'7f8355f0bf7151eb999f8ed325004f66c1c36939',
  enterpriseStandardBlob:'3c740f6abaa388fd387a917cc35fd505bb53f8ae'
});
export function buildRegistryProjection(source = crosswalk, relationSource = relationships, binding = bootstrap) {
  need(source.source.commit === sourcePin.osCommit && source.source.manifestBlob === sourcePin.registryManifestBlob, 'Registry lineage mismatch');
  need(relationSource.source.commit === source.source.commit && relationSource.source.manifestBlob === source.source.manifestBlob, 'Relationship lineage mismatch');
  need(JSON.stringify(relationSource.source.shards) === JSON.stringify(source.source.shards), 'Shard lineage mismatch');
  need(source.counts.records === 45 && source.counts.items === 316 && source.records.length === 45, 'Unexpected projection count');
  need(relationSource.productionEnabled === false && relationSource.physicalBinding === null, 'Relationship gate changed');
  need(binding.projectId === 'tiny-steps-admissions' && binding.databaseId === '(default)' && binding.localBootstrapException.id === 'ADMISSIONS-OWNER-BOOTSTRAP-ONLY-2026-11-29' && binding.approval.registryStorageBinding === false, 'Bootstrap scope changed');
  const records = new Map(), items = new Map();
  for (const record of source.records) {
    need(/^[A-Z]{3}$/.test(record.code) && !records.has(record.code) && typeof record.ownerDomain === 'string', 'Invalid record');
    const names = new Set();
    for (const item of record.items) {
      need(new RegExp('^'+record.code+'-[0-9]+$').test(item.itemId) && !items.has(item.itemId) && typeof item.semanticName === 'string' && !names.has(item.semanticName), 'Invalid item');
      names.add(item.semanticName);
      items.set(item.itemId, {recordCode:record.code,...structuredClone(item)});
    }
    records.set(record.code, structuredClone(record));
  }
  need(items.size === 316, 'Item count mismatch');
  for (const rel of relationSource.relationships) {
    const item = items.get(rel.itemId);
    need(item && item.recordCode === rel.from && item.semanticName === rel.field && item.reference === rel.to && records.has(rel.to) && item.cardinality === rel.cardinality && item.nullable === rel.nullable && rel.availability === 'held', 'Relationship mismatch: '+rel.itemId);
  }
  need(relationSource.gaps.every(g=>g.recordCode===null&&g.fieldIds.length===0&&g.storageBinding===null), 'Unreviewed gap allocation');
  const exact = {TEN:'tenants',ORG:'organisations',PER:'people',AUT:'authIdentities',MEM:'organisationMemberships',TMB:'tenantMemberships',CFG:'config',AUD:'auditLogs',ownerGrant:'admissionsAdministrationGrants'};
  need(Object.keys(binding.storageCandidates).length===9 && Object.entries(exact).every(([k,v])=>binding.storageCandidates[k]===v), 'Bootstrap mapping changed');
  return freeze({status:'design-only',productionAuthorized:false,sourcePin,records:[...records.values()],items:[...items.values()],relationships:structuredClone(relationSource.relationships),gaps:structuredClone(relationSource.gaps),bootstrapOnly:structuredClone(exact),queries:structuredClone(relationSource.queries)});
}
export const registry = buildRegistryProjection();
export const lookupRecord = code => registry.records.find(r=>r.code===code) ?? null;
export const lookupItem = id => registry.items.find(i=>i.itemId===id) ?? null;
export const authorityReview = freeze({
  productionAuthorized:false,
  ownerSessionOnly:true,
  existingBusinessRoles:structuredClone(roleDefinitions),
  existingCommands:structuredClone(commandMatrix),
  proposedWorkspaceTemplates:[
    ['Platform Owner',[],'existing read-only owner-session; not global business authority'],
    ['Platform Administrator',[],'delegated administration held'],
    ['Institution Founder / Director',[],'read-model access held'],
    ['Institution Administrator',['institution-manager'],'not equivalent to staff administration'],
    ['Campus Head',['branch-manager'],'exact campus'],
    ['Admissions Manager',['central-admissions'],'explicit organisation delegation'],
    ['Admissions Counsellor',['branch-counsellor','academy-counsellor'],'separate assigned physical/online scopes'],
    ['Marketing Executive',['acquisition'],'explicit funnel and organisation'],
    ['Academic Coordinator',[],'academic policy held'],
    ['Finance Manager',[],'finance authority held'],
    ['Accounts Executive',[],'finance recording held'],
    ['Auditor',[],'read-only audit policy held']
  ].map(([label,reviewRoleReferences,note])=>({label,reviewRoleReferences,note,grantEnabled:false}))
});
need(authorityReview.existingCommands.every(c=>c.availability==='held'), 'Business command gate changed');
need(authorityReview.proposedWorkspaceTemplates.every(t=>t.reviewRoleReferences.every(id=>authorityReview.existingBusinessRoles.some(r=>r.id===id))), 'Unknown role reference');
