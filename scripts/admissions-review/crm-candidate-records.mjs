// CRM-01C candidate-only fixture record contracts; never an authorization or storage adapter.
const schema={
  "inquiry": {
    "fields": {
      "inquiryReference": "inquiry",
      "leadReference": "lead",
      "receivedAt": "instant",
      "source": "source",
      "interest": "interest",
      "cycleReference": "cycle",
      "contactReference": "contact",
      "consentReference": "consent",
      "receiptReference": "receipt",
      "campusPreference": "nullable-campus"
    }
  },
  "lead": {
    "fields": {
      "leadReference": "lead",
      "prospectReference": "prospect",
      "firstInquiryAt": "instant",
      "lastInquiryAt": "instant",
      "status": "leadStatus",
      "revision": "revision"
    }
  },
  "prospect": {
    "fields": {
      "prospectReference": "prospect",
      "adultContactReference": "contact",
      "familyReference": "nullable-family",
      "relationshipStatus": "relationship",
      "revision": "revision"
    }
  },
  "consent": {
    "fields": {
      "consentReference": "consent",
      "contactReference": "contact",
      "purpose": "purpose",
      "decision": "decision",
      "noticeVersion": "notice",
      "decidedAt": "instant"
    }
  },
  "case": {
    "fields": {
      "caseReference": "case",
      "leadReference": "lead",
      "intentReference": "intent",
      "cycleReference": "cycle",
      "offeringReference": "offering",
      "openedAt": "instant",
      "stage": "stage",
      "revision": "revision"
    }
  }
};
const enums={
  "source": [
    "website",
    "whatsapp",
    "telephone",
    "walk-in",
    "referral",
    "digital-marketing"
  ],
  "interest": [
    "jee-main",
    "jee-advanced",
    "neet-ug",
    "tg-eapcet",
    "ap-eapcet",
    "mpc",
    "bipc",
    "mec",
    "cec",
    "school-stem",
    "undecided"
  ],
  "leadStatus": [
    "received",
    "qualified",
    "closed"
  ],
  "relationship": [
    "unverified",
    "verified"
  ],
  "purpose": [
    "callback",
    "marketing"
  ],
  "decision": [
    "granted",
    "declined",
    "withdrawn"
  ],
  "stage": [
    "opened",
    "counselling",
    "recommendation",
    "referral-ready",
    "referred",
    "closed"
  ]
};
function requireShape(value,keys){
 if(value===null||typeof value!=="object"||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error("plain object required");
 if(Reflect.ownKeys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))throw Error("unexpected or missing field");
 const out={};for(const k of keys){const d=Object.getOwnPropertyDescriptor(value,k);if(!d.enumerable||!Object.hasOwn(d,"value"))throw Error("data field required");out[k]=d.value;}return out;
}

function valid(kind,value){
 if(kind==="instant")return typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
 if(kind==="revision")return Number.isSafeInteger(value)&&value>=1;
 if(Object.hasOwn(enums,kind))return enums[kind].includes(value);
 if(kind.startsWith("nullable-"))return value===null||valid(kind.slice(9),value);
 return typeof value==="string"&&new RegExp("^sample-"+kind+"-[a-z0-9]{1,24}$").test(value);
}

function parseRecord(kind,input){
 if(!Object.hasOwn(schema,kind))throw Error("unknown record");
 const fields=schema[kind].fields,x=requireShape(input,Object.keys(fields));
 for(const [k,type] of Object.entries(fields))if(!valid(type,x[k]))throw Error("invalid "+k);
 if(kind==="lead"&&x.firstInquiryAt>x.lastInquiryAt)throw Error("inquiry chronology");
 return Object.freeze(x);
}

function parseScope(input){
 const x=requireShape(input,["tenant","organisation","funnel","campus"]);
 if(!valid("tenant",x.tenant)||!valid("org",x.organisation)||!["physical","online"].includes(x.funnel)||!valid("nullable-campus",x.campus)||x.funnel==="online"&&x.campus!==null)throw Error("invalid scope");
 return Object.freeze(x);
}

function sameScope(a,b){return ["tenant","organisation","funnel","campus"].every(k=>a[k]===b[k]);}

function evaluateIntakeFixture(input){
 const x=requireShape(input,["scope","inquiryScope","leadScope","prospectScope","consentScope","inquiry","lead","prospect","consent","asOf"]);
 const scope=parseScope(x.scope);for(const k of ["inquiryScope","leadScope","prospectScope","consentScope"])if(!sameScope(scope,parseScope(x[k])))throw Error("scope mismatch");
 const i=parseRecord("inquiry",x.inquiry),l=parseRecord("lead",x.lead),p=parseRecord("prospect",x.prospect),c=parseRecord("consent",x.consent);
 if(!valid("instant",x.asOf)||i.receivedAt>x.asOf||c.decidedAt>i.receivedAt||l.lastInquiryAt>x.asOf||i.receivedAt<l.firstInquiryAt||i.receivedAt>l.lastInquiryAt)throw Error("invalid evidence chronology");
 if(i.leadReference!==l.leadReference||l.prospectReference!==p.prospectReference||i.contactReference!==p.adultContactReference||i.contactReference!==c.contactReference||i.consentReference!==c.consentReference)throw Error("reference mismatch");
 if(c.purpose!=="callback"||c.decision!=="granted")throw Error("callback evidence required");
 if(scope.funnel==="online"&&(i.campusPreference!==null||i.source==="walk-in"))throw Error("online intake conflict");
 if(scope.campus!==null&&i.campusPreference!==null&&scope.campus!==i.campusPreference)throw Error("campus preference conflict");
 if(l.status!=="received")throw Error("lead not in intake state");
 return Object.freeze({candidate:true,productionAuthorized:false,marketingAuthorized:false,contactVerified:false,deliveryConfirmed:false});
}

function evaluateCaseFixture(input){
 const x=requireShape(input,["scope","leadScope","caseScope","lead","case","asOf","expectedLeadRevision"]);
 const scope=parseScope(x.scope);for(const k of ["leadScope","caseScope"])if(!sameScope(scope,parseScope(x[k])))throw Error("scope mismatch");
 const l=parseRecord("lead",x.lead),c=parseRecord("case",x.case);
 if(!valid("instant",x.asOf)||c.openedAt>x.asOf||c.openedAt<l.lastInquiryAt)throw Error("invalid case chronology");
 if(!valid("revision",x.expectedLeadRevision)||l.revision!==x.expectedLeadRevision||l.status!=="qualified"||c.leadReference!==l.leadReference||c.stage!=="opened"||c.revision!==1)throw Error("invalid case fixture");
 return Object.freeze({candidate:true,productionAuthorized:false,admissionConfirmed:false,enrollmentConfirmed:false});
}
export {parseRecord,parseScope,evaluateIntakeFixture,evaluateCaseFixture};
