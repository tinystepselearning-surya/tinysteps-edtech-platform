// DAL10: local-only translation approval contract. No authenticated identity or production publication.
import {createHash} from 'node:crypto';
import {releaseCandidate} from './admissions-dal05-workflow.mjs';
import {validateEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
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
 ,["అభ్యాస ఉదాహరణ: భావనలో తప్పా, లెక్కలో తప్పా?","2 kg ద్రవ్యరాశి ఉన్న వస్తువుపై నికర క్షితిజ సమాంతర బలం 6 N. ఒక విద్యార్థి న్యూటన్ రెండవ నియమం F = ma ను ఎంచుకుని, తప్పుగా a = F × m అని మార్చి 12 m/s² అని రాశాడు. బలాన్ని ద్రవ్యరాశితో గుణిస్తే N·kg ప్రమాణం వస్తుంది; అది త్వరణ ప్రమాణం కాదు. మొదటి తప్పు నియమం ఎంపికలో కాదు, సమీకరణాన్ని మార్చడంలో ఉంది. సరిచేస్తే a = F/m = 3 m/s². 4 kg ద్రవ్యరాశి ఉన్న వస్తువుపై 8 N నికర బలం పనిచేస్తే స్వయంగా సాధించండి: a = 2 m/s². తదుపరి వారంలో నికర బలం స్థిరంగా ఉన్నప్పుడు ద్రవ్యరాశి రెట్టింపైతే త్వరణం సగం ఎందుకు అవుతుందో వివరించండి."]
 ],
 application:'ఉదాహరణకు, ఇటీవల సాధించిన ప్రశ్నల నుంచి ఒక భావనకు సంబంధించిన తప్పును, ఒక లెక్కలో వచ్చిన తప్పును ఎంచుకోండి. కారణాలను తెలుసుకుని రెండు కొత్త ప్రశ్నలను సాధించండి. స్వయంగా ఇచ్చిన వివరణలను నమోదు చేసి తదుపరి వారంలో వాటిని మళ్లీ పరిశీలించండి. ఇది సాధారణ అభ్యాస పరిశోధనకు అనుగుణమైన సూచన మాత్రమే; JEE విద్యార్థులపై ప్రత్యేకంగా పరీక్షించిన పద్ధతి కాదు.',
 limitations:'ఈ పరిశోధన సాధారణ అభ్యాసానికి సంబంధించినది. ఇది నిర్దిష్ట మార్కులు, ర్యాంకులు లేదా ప్రవేశ ఫలితాలకు హామీ ఇవ్వదు.',
 questions:[{q:'తప్పు సమాధానాలను మాత్రమే పరిశీలించాలా?',a:'లేదు. కారణాన్ని స్వయంగా వివరించలేకపోతే సరైన సమాధానాలను కూడా పరిశీలించండి.'},{q:'కష్టమైన అంశాన్ని ఎలా పునశ్చరణ చేయాలి?',a:'మూల భావనను చదివి, నోట్స్ చూడకుండా మరో ప్రశ్న సాధించి, తర్వాత మళ్లీ అభ్యాసం చేయండి.'},{"q":"తప్పుల పట్టికను ఎలా ప్రారంభించాలి?","a":"ప్రశ్న, మొదటి ప్రయత్నంలోని తర్కం, మొదట తప్పిన దశ, తదుపరి అభ్యాసాన్ని నమోదు చేయండి."},
{"q":"భావనలో తప్పును ఎలా గుర్తించాలి?","a":"లెక్కను పరిశీలించే ముందు భౌతిక లేదా గణిత సంబంధాన్ని వివరించగలరో చూసుకోండి."},
{"q":"సరైన సమాధానం ఊహతో వచ్చిందంటే?","a":"కారణాన్ని వివరించి సంబంధిత ప్రశ్నను స్వయంగా సాధించే వరకు దానిని ఇంకా నిర్ధారణ కాని సమాధానంగా చూడండి."},
{"q":"ప్రతి తప్పుకు సమాన సమయం ఇవ్వాలా?","a":"తరచూ వచ్చే భావనాపరమైన ఇబ్బందులకు, మూల భావనల లోపాలకు ప్రాధాన్యం ఇవ్వండి. ఒక్కసారి వచ్చిన చిన్న తప్పును తగిన విధంగా సరిచేయండి."},
{"q":"సమాధానాన్ని కాపీ చేయకుండా ఎలా నేర్చుకోవాలి?","a":"మొదటి ఇబ్బందికి అవసరమైన వివరణ మాత్రమే చదివి, దానిని మూసి, తర్కాన్ని స్వయంగా పునర్నిర్మించండి."},
{"q":"అదే తప్పు మళ్లీ వస్తే ఏమి చేయాలి?","a":"లోపించిన మూల భావనను గుర్తించడానికి ఉపాధ్యాయుని సహాయం తీసుకోండి. మార్గదర్శక ఉదాహరణ తర్వాత కొత్త ప్రశ్న సాధించండి."},
{"q":"తప్పు సరిచేసిన తర్వాత పురోగతిని ఎలా చూడాలి?","a":"నోట్స్ లేకుండా మారిన ప్రశ్నను సాధించి, వివరణను మునుపటి తర్కంతో పోల్చండి."},
{"q":"తదుపరి వారంలో ఏమి పునశ్చరణ చేయాలి?","a":"ఇంకా పరిష్కారం కాని తప్పులతో పాటు ముందుగా సరిచేసిన కొన్ని భావనలను మళ్లీ పరీక్షించండి."}]
});
// L1-05: translated presentation only. URLs, programme and learning stage always come from the approved English revision.
export const teluguResourceStageLabels=Object.freeze({explore:'పరిశీలించండి',learn:'అర్థం చేసుకోండి',practise:'అభ్యాసం చేయండి',assess:'అంచనా వేసుకోండి',revise:'పునశ్చరణ చేయండి'});
export const teluguResourceHeading='అకాడమీ వనరులతో అభ్యాసాన్ని కొనసాగించండి';
export const teluguResourceNotice='ఈ లింకులు అకాడమీ అభ్యాస వనరులకు తీసుకెళ్తాయి. గమ్యపేజీలలో ఉపయోగించే భాష మారవచ్చు.';
export const sampleResourceTranslations=Object.freeze([
 Object.freeze({id:'force',label:'న్యూటన్ గమన నియమాలు',reason:'నికర బలానికి సంబంధించిన సమీకరణాన్ని మళ్లీ పరిశీలించండి. త్వరణాన్ని కనుగొనడానికి F = ma ను మార్చి, విలువలను ప్రతిక్షేపించే ముందు ప్రమాణాలను సరిచూసుకోండి.'}),
 Object.freeze({id:'bank',label:'JEE Main ప్రశ్నల నిధి',reason:'ఇంతకు ముందు సాధించని ఒక ప్రశ్నను ఎంచుకోండి. మీ ప్రయత్నంలో సరిచేయాల్సిన మొదటి దశను గుర్తించండి.'})
]);
export function translatedResourceRows(approvedResources,translations){
 const source=validateEditorialResources(approvedResources);
 if(translations===undefined&&source.length===0)return [];
 check(Array.isArray(translations)&&translations.length===source.length,'Translate every selected Academy resource');
 const seen=new Set();
 for(let i=0;i<source.length;i++){
  const item=translations[i];
  check(exact(item,['id','label','reason'])&&item.id===source[i].id&&!seen.has(item.id),'Translation resource identity or order mismatch');
  check(telugu(item.label,180)&&telugu(item.reason,600),'Complete Telugu resource labels and explanations required');
  seen.add(item.id);
 }
 return source.map((x,i)=>({...x,label:translations[i].label,reason:translations[i].reason,stageLabel:teluguResourceStageLabels[x.stage]}));
}
export function articleLanguagePaths(topic,id){
 check(slug(topic)&&slug(id)&&['intermediate','jee','neet','eapcet','career-guidance','parent-guidance'].includes(topic),'Invalid editorial identity');
 return {en:'/sri-raama/insights/'+topic+'/'+id+'/',te:regionalRoot+topic+'/'+id+'/'};
}
export function validateTranslation(record,content,asOf){
 const release=releaseCandidate(record,asOf);
 check(record.examScope.mode==='evergreen','Year-specific translations require a separate official-fact translation review');
 const fields=['title','summary','answer','sections','application','limitations','questions'];
 check(exact(content,fields)||exact(content,[...fields,'resources']),'Unexpected translation fields');
 translatedResourceRows(record.evidence.resources,content.resources);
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
