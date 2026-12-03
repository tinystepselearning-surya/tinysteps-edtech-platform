// Candidate browser transport, shared Firebase sign-in pattern with the existing owner portal.
// No persistent token storage, no password proxy, no automatic refresh. Caller owns the short session.
export const editorialWorkspaceEnabled=false;
const project='tiny-steps-admissions',app='1:528333125571:web:ab049091470bbdf383ef76';
const tokenValid=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,8192}$/.test(x);
const deny=()=>{throw Error('Sign-in unavailable. Check your credentials or contact the platform owner.');};
export async function requestEditorialSession({email,password,request=fetch}){
 // Pure transport can be tested with injected fetch; the built held workspace cannot invoke it.
 if(typeof email!=='string'||email.length<3||email.length>254||typeof password!=='string'||!password||password.length>128)deny();
 try{
  const cfgResponse=await request('/__/firebase/init.json',{cache:'no-store',redirect:'error',credentials:'same-origin'});
  if(!cfgResponse.ok)deny();const cfg=await cfgResponse.json();
  if(cfg.projectId!==project||cfg.appId!==app||typeof cfg.apiKey!=='string'||!cfg.apiKey||cfg.apiKey.length>256)deny();
  const signed=await request('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(cfg.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.trim(),password,returnSecureToken:true}),cache:'no-store',redirect:'error',credentials:'omit'});
  if(!signed.ok)deny();const result=await signed.json();if(!tokenValid(result.idToken))deny();
  const checked=await request('/surya/blogs/api/session',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+result.idToken},body:'{}',cache:'no-store',redirect:'error',credentials:'same-origin'});
  if(!checked.ok)deny();const session=await checked.json();
  if(!['platform-admin','founder'].includes(session.role)||typeof session.sessionKey!=='string'||!/^[a-f0-9]{64}$/.test(session.sessionKey)||!Number.isFinite(session.expiresAt)||session.expiresAt<=Date.now()||session.productionAuthorized!==false)deny();
  return {token:result.idToken,session};
 }catch{deny();}
}
