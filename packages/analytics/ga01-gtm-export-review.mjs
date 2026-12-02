// Conservative inventory of an owner-exported GTM version; never authorize publication.
import {platforms} from './ga01-policy.mjs';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safeType=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)?x:'UNKNOWN';
const counts=rows=>Object.fromEntries([...new Set(rows.map(x=>safeType(x?.type)))].sort().map(t=>[t,rows.filter(x=>safeType(x?.type)===t).length]));
const supportedTags=new Set(['googtag','gaawc','gaawe','dest_ga']);
export function inspectExport(platform,document){
 if(!Object.hasOwn(platforms,platform))throw Error('Unknown platform');
 const p=platforms[platform],v=document?.containerVersion;
 if(!object(document)||!object(v)||!object(v.container)||v.container.publicId!==p.container)throw Error('Wrong or unsupported container export');
 if(typeof v.containerVersionId!=='string'||!/^\d+$/.test(v.containerVersionId))throw Error('Missing version identifier');
 for(const key of ['tag','trigger','variable','customTemplate','client','transformation','zone','gtagConfig'])if(v[key]!==undefined&&!Array.isArray(v[key]))throw Error('Invalid export inventory');
 const tags=v.tag??[],triggers=v.trigger??[],variables=v.variable??[];
 const destinations=new Set(),suspicious=[];
 // Inventory literal destination IDs only. Template variables and Google tag destination
 // configuration outside this export are not resolved; manual verification is mandatory.
 function walk(x){
  if(typeof x==='string'){for(const m of x.matchAll(/\b(?:G-[A-Z0-9]+|AW-\d+|DC-\d+|GT-[A-Z0-9]+|GTM-[A-Z0-9]+)\b/g))destinations.add(m[0]);return;}
  if(Array.isArray(x)){x.forEach(walk);return;}
  if(object(x))Object.values(x).forEach(walk);
 }
 for(const tag of tags){walk(tag?.parameter??[]);if(!supportedTags.has(tag?.type))suspicious.push('UNREVIEWED_TAG_TYPE');}
 for(const variable of variables)walk(variable?.parameter??[]);
 walk(v.container.tagIds??[]);
 const settings=v.gtagConfig??[];for(const setting of settings)walk(setting?.parameter??[]);
 if((v.customTemplate??[]).length||(v.client??[]).length||(v.transformation??[]).length||(v.zone??[]).length)suspicious.push('CUSTOM_OR_SERVER_COMPONENT');
 if(!tags.length)suspicious.push('NO_TAGS_IN_EXPORT');
 if(!destinations.has(p.measurement))suspicious.push('EXPECTED_LITERAL_MEASUREMENT_NOT_FOUND');
 if([...destinations].some(d=>d.startsWith('AW-')||d.startsWith('DC-')||(d.startsWith('G-')&&d!==p.measurement)||(d.startsWith('GTM-')&&d!==p.container)))suspicious.push('UNEXPECTED_LITERAL_DESTINATION');
 // Only safe aggregate counts and flags are returned. Never emit raw settings, variable
 // values, tag names, account IDs, secrets or the container export itself.
 return {mode:'EXPORT_INVENTORY_ONLY_NOT_VERIFIED',platform,container:p.container,version:v.containerVersionId,workspaceExport:v.containerVersionId==='0',expectedMeasurement:p.measurement,tagTypes:counts(tags),triggerTypes:counts(triggers),variableTypes:counts(variables),containerSettingTypes:counts(settings),literalExpectedMeasurementFound:destinations.has(p.measurement),flags:[...new Set(suspicious)].sort(),publishedVersionVerified:false,destinationVerified:false,triggerAndConsentSemanticsVerified:false,livePayloadVerified:false,deployAuthorized:false};
}
