import {clauseAudit,clauseBank,preservedSeries} from '../packages/academy/tg-eapcet/clause-bank.ts';
const report=clauseAudit(),bank=clauseBank();
console.log(JSON.stringify({...report,reviewQueue:process.argv.includes('--queue')?bank.catalogue.filter(c=>c.evidenceStatus==='unverified'):undefined,existingPapers:['engineering','agriculture-pharmacy'].flatMap(stream=>preservedSeries(stream).map(p=>({stream,index:p.index,questions:p.cells.reduce((n,c)=>n+c.selected.length,0),publicationReady:p.publicationReady})))},null,2));
