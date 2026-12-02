// DAL10: local-only translation approval contract. No authenticated identity or production publication.
import {createHash} from 'node:crypto';
import {releaseCandidate} from './admissions-dal05-workflow.mjs';
export const regionalRoot='/sri-raama/insights/te/';
export const origin='https://admissions.tinystepslearning.com';
const slug=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const telugu=(s,max=8000)=>typeof s==='string'&&s.length<=max&&/[\u0C00-\u0C7F]/u.test(s);
const check=(ok,message)=>{if(!ok)throw Error(message);};
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const sampleTranslation=Object.freeze({
 title:'తప్పుల విశ్లేషణతో వారపు అధ్యయన ప్రణాళికను మెరుగుపరచడం',
 summary:'అభ్యాసంలో ఎదురైన ఇబ్బందులను గుర్తించి, తదుపరి పునశ్చరణకు ప్రాధాన్యాలు నిర్ణయించండి.',
 answer:'అర్థం కాని అంశాలను గుర్తించండి. మూల భావనను మళ్లీ నేర్చుకుని, కొంత విరామం తర్వాత స్వయంగా ప్రశ్నలకు సమాధానాలు ఇవ్వండి.',
 sections:[
 ['అభ్యాసం నుంచి ఆధారాలను సేకరించండి','ప్రశ్నలు సాధించిన తర్వాత స్వయంగా వివరించలేని సమాధానాలను గుర్తించండి. సరైన సమాధానం వచ్చినా, దానికి ఉపయోగించిన తర్కం అర్థమైందో లేదో చూసుకోండి. ఉదాహరణకు, ఘర్షణ ఉన్న ఉపరితలంపై కదిలే వస్తువుకు సంబంధించిన ప్రశ్నకు విద్యార్థి సరైన సమాధానం ఇచ్చినా, జారే దిశకు వ్యతిరేకంగా ఘర్షణ ఎందుకు పనిచేస్తుందో వివరించలేకపోతే దానిని ఇంకా నేర్చుకోవాల్సిన అంశంగా గుర్తించండి. ప్రశ్నను, విద్యార్థి చేసిన లెక్కలను భద్రపరచండి.'],
 ['ఇబ్బందిని వర్గీకరించండి','భావన అర్థం కాకపోతే మూల భావనను చదవండి. లెక్కలో తప్పు వస్తే నెమ్మదిగా పరిశీలించి మరో ఉదాహరణ సాధించండి. సమయ నిర్వహణ కష్టమైతే తెలిసిన ప్రశ్నలతో సమయపరిమితిలో అభ్యాసం చేయండి. గుర్తు తప్పుగా ఉపయోగించడం, ఘర్షణ భావనను తప్పుగా అర్థం చేసుకోవడం ఒకే తప్పు సమాధానానికి దారితీయవచ్చు. మొదట ఏ దశలో ఇబ్బంది వచ్చిందో గుర్తించండి. భావన స్పష్టంగా లేకపోతే బలాల చిత్రాన్ని గీయండి; భావన స్పష్టంగా ఉంటే గుర్తులు, ప్రమాణాలను విడిగా పరిశీలించండి.'],
 ['లక్ష్యంతో పునశ్చరణ చేయండి','తరచూ ఎదురయ్యే రెండు లేదా మూడు ఇబ్బందులను ఎంచుకోండి. సంబంధిత వివరణను చదివి, సహాయం లేకుండా మరో ప్రశ్న సాధించండి. ఇప్పుడు ఏమి వివరించగలరో నమోదు చేయండి. యాంత్రిక శాస్త్రంలోని ఒక భావనను సరిచేసేటప్పుడు మొదటి సమస్యకు సంబంధించిన చిత్రాన్ని గీసి సూత్రాన్ని మాటల్లో వివరించండి. ఉపరితలం లేదా బలం మారిన మరో సమస్యను స్వయంగా సాధించండి. సహాయం లేకుండా పద్ధతిని సమర్థించగలరో నమోదు చేయండి. ఒక్కసారి సరిచేయడం మాత్రమే స్వతంత్ర అవగాహనకు ఆధారం కాదు.'],
 ['తదుపరి వారంలో పురోగతిని పరిశీలించండి','మునుపటి ప్రయత్నాలతో కొత్త అభ్యాసాన్ని పోల్చండి. అదే ఇబ్బంది కొనసాగితే అవసరమైన మూల భావనను గుర్తించడానికి ఉపాధ్యాయుని సహాయం కోరండి. లక్ష్యం స్వతంత్ర అవగాహన. అంశం, మొదటి ఇబ్బంది, సరిచేసే అభ్యాసం, తదుపరి ప్రయత్నం ఫలితం అనే వివరాలతో చిన్న పట్టిక తయారు చేయండి. రెండో ప్రశ్న కూడా కష్టంగా ఉంటే మరో పరీక్షకు బదులుగా ఉపాధ్యాయుని ఉదాహరణ, మార్గదర్శక అభ్యాసం కోరండి. తదుపరి వారపు ప్రణాళికలో పట్టికను పరిశీలించండి.']
 ],
 application:'ఉదాహరణకు, ఇటీవల సాధించిన ప్రశ్నల నుంచి ఒక భావనకు సంబంధించిన తప్పును, ఒక లెక్కలో వచ్చిన తప్పును ఎంచుకోండి. కారణాలను తెలుసుకుని రెండు కొత్త ప్రశ్నలను సాధించండి. స్వయంగా ఇచ్చిన వివరణలను నమోదు చేసి తదుపరి వారంలో వాటిని మళ్లీ పరిశీలించండి. ఇది సాధారణ అభ్యాస పరిశోధనకు అనుగుణమైన సూచన మాత్రమే; JEE విద్యార్థులపై ప్రత్యేకంగా పరీక్షించిన పద్ధతి కాదు.',
 limitations:'ఈ పరిశోధన సాధారణ అభ్యాసానికి సంబంధించినది. ఇది నిర్దిష్ట మార్కులు, ర్యాంకులు లేదా ప్రవేశ ఫలితాలకు హామీ ఇవ్వదు.',
 questions:[{q:'తప్పు సమాధానాలను మాత్రమే పరిశీలించాలా?',a:'లేదు. కారణాన్ని స్వయంగా వివరించలేకపోతే సరైన సమాధానాలను కూడా పరిశీలించండి.'},{q:'కష్టమైన అంశాన్ని ఎలా పునశ్చరణ చేయాలి?',a:'మూల భావనను చదివి, నోట్స్ చూడకుండా మరో ప్రశ్న సాధించి, తర్వాత మళ్లీ అభ్యాసం చేయండి.'}]
});
export function articleLanguagePaths(topic,id){
 check(slug(topic)&&slug(id)&&['intermediate','jee','neet','eapcet','career-guidance','parent-guidance'].includes(topic),'Invalid editorial identity');
 return {en:'/sri-raama/insights/'+topic+'/'+id+'/',te:regionalRoot+topic+'/'+id+'/'};
}
function validateTranslation(record,content,asOf){
 const release=releaseCandidate(record,asOf);
 check(record.examScope.mode==='evergreen','Year-specific translations require a separate official-fact translation review');
 check(exact(content,['title','summary','answer','sections','application','limitations','questions']),'Unexpected translation fields');
 check(telugu(content.title,180)&&telugu(content.summary,500)&&telugu(content.answer)&&telugu(content.application)&&telugu(content.limitations),'Complete Telugu fields required');
 check(Array.isArray(content.sections)&&content.sections.length===record.article.sections.length&&content.sections.every(s=>Array.isArray(s)&&s.length===2&&s.every(v=>telugu(v))),'Translate every article section');
 const questions=record.evidence.questions||[];
 check(Array.isArray(content.questions)&&content.questions.length===questions.length&&content.questions.every(q=>exact(q,['q','a'])&&telugu(q.q)&&telugu(q.a)),'Translate every question');
 return release.digest;
}
export function approveTranslation(record,content,{asOf,admin,founder,confirmMeaning=false,confirmAttribution=false}={}){
 const sourceDigest=validateTranslation(record,content,asOf);
 check(admin?.role==='platform-admin'&&founder?.role==='founder'&&typeof admin.id==='string'&&admin.id.trim()&&founder.id===record.author.id&&admin.id!==founder.id&&confirmMeaning===true&&confirmAttribution===true,'Independent admin translation review and founder approval required');
 const payload={sourceDigest,language:'te-IN',content:structuredClone(content),reviewerId:admin.id,ownerId:founder.id,approvedAt:asOf};
 return {mode:'LOCAL_CANDIDATE_ONLY',payload,digest:digest(payload)};
}
export function checkedTranslation(record,candidate,asOf){
 const p=candidate?.payload;
 check(candidate?.mode==='LOCAL_CANDIDATE_ONLY'&&p&&candidate.digest===digest(p)&&date(p.approvedAt)&&p.approvedAt<=asOf&&p.language==='te-IN','Invalid translation approval');
 check(p.sourceDigest===validateTranslation(record,p.content,asOf),'Source revision changed; translation requires review');
 check(p.sourceDigest===validateTranslation(record,p.content,p.approvedAt),'Source approval chronology invalid');
 check(typeof p.reviewerId==='string'&&p.reviewerId.trim()&&typeof p.ownerId==='string'&&p.ownerId.trim()&&p.reviewerId!==p.ownerId&&p.ownerId===record.author.id,'Invalid translation review identities');
 return structuredClone(p);
}
export function languageAlternates(paths){
 return [{'lang':'en-IN',url:origin+paths.en},{lang:'te-IN',url:origin+paths.te},{lang:'x-default',url:origin+paths.en}];
}
export function sharingLinks(path,title){
 check(typeof path==='string'&&/^\/sri-raama\/insights\/(?:te\/)?(?:intermediate|jee|neet|eapcet|career-guidance|parent-guidance)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(path)&&typeof title==='string'&&title.trim(),'Invalid editorial share target');
 const url=origin+path;
 return {linkedin:'https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(url),whatsapp:'https://wa.me/?text='+encodeURIComponent(title+' — '+url),email:'mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(url)};
}
