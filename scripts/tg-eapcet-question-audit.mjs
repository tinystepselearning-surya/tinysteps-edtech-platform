import {questionAudit,disjointDraftMocks} from '../packages/academy/tg-eapcet/chapter-bank.ts';
const audit=questionAudit();
console.log(JSON.stringify({...audit,mockReadiness:['engineering','agriculture-pharmacy'].map(stream=>({stream,mocks:disjointDraftMocks(stream,3).map(m=>({index:m.index,missing:m.missing,complete:m.complete}))}))},null,2));
