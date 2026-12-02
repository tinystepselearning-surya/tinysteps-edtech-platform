// Server-side lifecycle checks. TTL is eventual deletion, not access authorization.
export const maxRetentionDays=365;
export const validRetentionDays=days=>Number.isSafeInteger(days)&&days>=1&&days<=maxRetentionDays;
export function expiryMillis(value){
 if(value instanceof Date)return value.getTime();
 if(value&&typeof value.toMillis==='function')return value.toMillis();
 return NaN;
}
export function isEnquiryCurrent(record,now){
 const received=expiryMillis(record?.receivedAt),expires=expiryMillis(record?.expiresAt);
 return Number.isSafeInteger(now)&&Number.isFinite(received)&&Number.isFinite(expires)&&received>=0&&received<=now&&expires>now&&expires-received<=maxRetentionDays*86400000;
}
export function privacyReleaseApproved(env,noticeVersion,retentionDays){
 return validRetentionDays(retentionDays)&&env?.ADMISSIONS_PUBLIC_ENQUIRY_PRIVACY_APPROVED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_CUSTOMER_TTL_VERIFIED==='true'&&env?.ADMISSIONS_PUBLIC_ENQUIRY_APPROVED_NOTICE_VERSION===noticeVersion;
}
