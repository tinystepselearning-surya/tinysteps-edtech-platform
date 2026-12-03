import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRecord,parseScope,evaluateIntakeFixture,evaluateCaseFixture} from '../scripts/admissions-review/crm-candidate-records.mjs';
const scope={"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null};
const fixture={"scope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"inquiryScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"leadScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"prospectScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"consentScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"asOf":"2026-12-03T04:00:00.000Z","inquiry":{"inquiryReference":"sample-inquiry-a","leadReference":"sample-lead-a","receivedAt":"2026-12-03T04:00:00.000Z","source":"website","interest":"jee-main","cycleReference":"sample-cycle-a","contactReference":"sample-contact-a","consentReference":"sample-consent-a","receiptReference":"sample-receipt-a","campusPreference":null},"lead":{"leadReference":"sample-lead-a","prospectReference":"sample-prospect-a","firstInquiryAt":"2026-12-03T04:00:00.000Z","lastInquiryAt":"2026-12-03T04:00:00.000Z","status":"received","revision":1},"prospect":{"prospectReference":"sample-prospect-a","adultContactReference":"sample-contact-a","familyReference":null,"relationshipStatus":"unverified","revision":1},"consent":{"consentReference":"sample-consent-a","contactReference":"sample-contact-a","purpose":"callback","decision":"granted","noticeVersion":"sample-notice-a","decidedAt":"2026-12-03T03:00:00.000Z"}};
const caseFixture={"scope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"leadScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"caseScope":{"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},"asOf":"2026-12-03T04:00:00.000Z","expectedLeadRevision":2,"lead":{"leadReference":"sample-lead-a","prospectReference":"sample-prospect-a","firstInquiryAt":"2026-12-03T04:00:00.000Z","lastInquiryAt":"2026-12-03T04:00:00.000Z","status":"qualified","revision":2},"case":{"caseReference":"sample-case-a","leadReference":"sample-lead-a","intentReference":"sample-intent-a","cycleReference":"sample-cycle-a","offeringReference":"sample-offering-a","openedAt":"2026-12-03T04:00:00.000Z","stage":"opened","revision":1}};
const cases=[
["valid intake",()=>evaluateIntakeFixture(fixture).productionAuthorized===false,false],
["valid case",()=>evaluateCaseFixture(caseFixture).admissionConfirmed===false,false],
["extra PII",()=>evaluateIntakeFixture({...fixture,inquiry:{...fixture.inquiry,mobile:"9999999999"}}),true],
["foreign tenant",()=>evaluateIntakeFixture({...fixture,leadScope:{...scope,tenant:"sample-tenant-b"}}),true],
["foreign org",()=>evaluateIntakeFixture({...fixture,consentScope:{...scope,organisation:"sample-org-b"}}),true],
["wrong lead reference",()=>evaluateIntakeFixture({...fixture,inquiry:{...fixture.inquiry,leadReference:"sample-lead-b"}}),true],
["different contact",()=>evaluateIntakeFixture({...fixture,consent:{...fixture.consent,contactReference:"sample-contact-b"}}),true],
["marketing not callback",()=>evaluateIntakeFixture({...fixture,consent:{...fixture.consent,purpose:"marketing"}}),true],
["withdrawn consent",()=>evaluateIntakeFixture({...fixture,consent:{...fixture.consent,decision:"withdrawn"}}),true],
["future consent",()=>evaluateIntakeFixture({...fixture,consent:{...fixture.consent,decidedAt:"2026-12-04T03:00:00.000Z"}}),true],
["unsupported interest",()=>evaluateIntakeFixture({...fixture,inquiry:{...fixture.inquiry,interest:"bitsat-preparation"}}),true],
["closed lead",()=>evaluateIntakeFixture({...fixture,lead:{...fixture.lead,status:"closed"}}),true],
["invalid timestamp",()=>parseRecord("lead",{...fixture.lead,firstInquiryAt:"2026-02-30T00:00:00.000Z"}),true],
["nonfixture identity",()=>parseRecord("prospect",{...fixture.prospect,prospectReference:"real-user"}),true],
["online campus",()=>parseScope({...scope,funnel:"online",campus:"sample-campus-a"}),true],
["stale revision",()=>evaluateCaseFixture({...caseFixture,expectedLeadRevision:1}),true],
["unqualified case",()=>evaluateCaseFixture({...caseFixture,lead:fixture.lead,expectedLeadRevision:1}),true],
["terminal case",()=>evaluateCaseFixture({...caseFixture,case:{...caseFixture.case,stage:"closed"}}),true],
["cross funnel",()=>evaluateCaseFixture({...caseFixture,caseScope:{...scope,funnel:"online"}}),true],
["unknown record",()=>parseRecord("constructor",{}),true]
];
for(const [name,fn,negative] of cases)test(name,()=>{if(negative)assert.throws(fn);else assert.equal(fn(),true);});
