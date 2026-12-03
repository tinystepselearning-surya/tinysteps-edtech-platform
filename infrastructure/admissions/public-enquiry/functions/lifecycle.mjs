// Server-side lifecycle checks. TTL is eventual deletion, not access authorization.
export const maxRetentionDays=365;
export const validRetentionDays=days=>Number.isSafeInteger(days)&&days>=1&&days<=maxRetentionDays;
export function expiryMillis(value){
 if(value instanceof Date)return value.getTime();
 if(value&&typeof value.toMillis==='function')return value.toMillis();
 return NaN;
}
// Allow at most five seconds of server clock skew for an identical replay.
// An older transaction can observe a later request that committed first.
const replayClockSkewMs=5000;
function validLifetime(record,now,skewMs){
 const received=expiryMillis(record?.receivedAt),expires=expiryMillis(record?.expiresAt);
 return Number.isSafeInteger(now)&&now>=0&&Number.isFinite(received)&&Number.isFinite(expires)&&received>=0&&received<=now+skewMs&&expires>now&&expires>received&&expires-received<=maxRetentionDays*86400000;
}
export function isEnquiryCurrent(record,now){return validLifetime(record,now,0);}
export function isEnquiryReplayable(record,now){return validLifetime(record,now,replayClockSkewMs);}
export function privacyReleaseApproved(env,noticeVersion,retentionDays){
 return validRetentionDays(retentionDays)&&env?.ADMISSIONS_PUBLIC_ENQUIRY_PRIVACY_APPROVED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_APPROVED_NOTICE_VERSION===noticeVersion;
}

// Exact registered Academy application and independently approved family consent.
// A syntactically valid different App Check app must not activate public intake.
export const registeredAcademyEnquiryAppId='1:528333125571:web:67e757ca3889b49683ef76';
export function familyIntakeActivationApproved(env,{noticeVersion,retentionDays,production}={}){
 return (env?.ADMISSIONS_PUBLIC_ENQUIRY_MODE===undefined||env.ADMISSIONS_PUBLIC_ENQUIRY_MODE==='app-check')&&production===true&&env?.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_INGRESS_VERIFIED==='true'&&env?.ADMISSIONS_ACADEMY_APP_CHECK_APP_ID===registeredAcademyEnquiryAppId&&env?.ADMISSIONS_PUBLIC_ENQUIRY_FAMILY_CONSENT_VERIFIED==='true'&&privacyReleaseApproved(env,noticeVersion,retentionDays);
}

// Explicit owner-selected unauthenticated public intake, not verified caller identity.
export function basicFamilyIntakeActivationApproved(env,{noticeVersion,retentionDays,production}={}){
 return production===true&&env?.ADMISSIONS_PUBLIC_ENQUIRY_MODE==='basic'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_ENABLED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_FAMILY_CONSENT_VERIFIED==='true'&&privacyReleaseApproved(env,noticeVersion,retentionDays);
}
