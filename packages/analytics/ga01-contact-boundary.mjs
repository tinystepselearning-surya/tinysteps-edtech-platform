// Conservative static review, not evidence of runtime absence of sensitive controls.
export function reviewContactSurface(html){
 const inputs=[...html.matchAll(/<input\b[^>]*>/gi)].map(m=>m[0]);
 const sensitive=inputs.filter(t=>/\b(?:name\s*=\s*["'](?:adultName|mobile|parentName|studentName|email|phone)["']|type\s*=\s*["'](?:tel|email|password)["']|autocomplete\s*=\s*["'](?:name|tel|email)["'])/i.test(t));
 const forms=/<(?:form|textarea|iframe)\b/i.test(html);
 return {formOrEmbeddedSurface:forms,contactInputCount:sensitive.length,enabledContactInputCount:sensitive.filter(t=>!/\sdisabled(?:\s|=|>)/i.test(t)).length,requiresSeparation:forms||sensitive.length>0};
}

// A second, conservative browser gate. Hidden/disabled controls are not isolation.
export function documentHasContactSurface(doc){
 return !!doc.querySelector('form,textarea,iframe,[contenteditable]:not([contenteditable="false"]),input:not([type="radio" i]):not([type="checkbox" i]):not([type="button" i]):not([type="submit" i]):not([type="reset" i])');
}
