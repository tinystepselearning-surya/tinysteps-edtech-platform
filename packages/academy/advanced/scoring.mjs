// Phase 20.1: isolated practice-only scoring; not an official marking scheme.
const invariant=(ok,message)=>{if(!ok)throw new Error(message);};
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const decimal=v=>{
 invariant(typeof v==='string'&&/^[+-]?(?:\d{1,12}(?:\.\d{1,8})?|\.\d{1,8})$/.test(v),'Invalid decimal');
 const [w='',f='']=v.replace(/^[+-]/,'').split('.');
 const whole=w.replace(/^0+/,'')||'0',frac=f.replace(/0+$/,'');
 return (v.startsWith('-')&&(whole!=='0'||frac)?'-':'')+whole+(frac?'.'+frac:'');
};
export function validateItem(item){
 invariant(item&&['single-choice','multiple-correct','numeric'].includes(item.format),'Unsupported format');
 if(item.format==='numeric'){decimal(item.correct);return;}
 invariant(Array.isArray(item.options)&&item.options.length===4&&item.options.every(o=>o&&typeof o.id==='string'&&o.id.length>0&&typeof o.text==='string'&&o.text.trim()),'Four options required');
 const ids=item.options.map(o=>o.id);
 invariant(new Set(ids).size===4,'Duplicate option');
 invariant(Array.isArray(item.correct)&&new Set(item.correct).size===item.correct.length&&item.correct.every(x=>ids.includes(x)),'Invalid key');
 invariant(item.format==='single-choice'?item.correct.length===1:item.correct.length>=2,'Invalid key size');
}
export function scoreAdvanced(item,response,rule){
 validateItem(item);
 invariant(rule&&int(rule.full,1,100)&&int(rule.wrong,-100,0)&&rule.blank===0&&int(rule.partialPerCorrect,0,rule.full),'Invalid practice rule');
 invariant(item.format==='multiple-correct'?rule.partialPerCorrect*(item.correct.length-1)<rule.full:rule.partialPerCorrect===0,'Invalid partial credit');
 if(response===null)return {outcome:'blank',points:0};
 if(item.format==='numeric')return decimal(response)===decimal(item.correct)?{outcome:'correct',points:rule.full}:{outcome:'incorrect',points:rule.wrong};
 invariant(Array.isArray(response)&&response.length>0&&new Set(response).size===response.length&&response.every(x=>item.options.some(o=>o.id===x)),'Invalid choices');
 invariant(item.format!=='single-choice'||response.length===1,'Single choice required');
 if(response.some(x=>!item.correct.includes(x)))return {outcome:'incorrect',points:rule.wrong};
 if(response.length===item.correct.length)return {outcome:'correct',points:rule.full};
 return rule.partialPerCorrect>0?{outcome:'partial',points:response.length*rule.partialPerCorrect}:{outcome:'incorrect',points:rule.wrong};
}
export function learnerItem(item){
 validateItem(item);
 return {id:item.id,subject:item.subject,conceptIds:[...item.conceptIds],format:item.format,stem:item.stem,...(item.options?{options:item.options.map(o=>({id:o.id,text:o.text}))}:{})};
}
