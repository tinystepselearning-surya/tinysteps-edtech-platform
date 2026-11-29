const project='tiny-steps-admissions',app='1:528333125571:web:ab049091470bbdf383ef76';
const $=id=>document.getElementById(id);
const form=$('sign-in'),submit=$('submit'),message=$('message'),pw=$('password'),email=$('email');
let busy=false;
function logout(){form.reset();$('workspace').hidden=true;$('login').hidden=false;message.textContent='';$('display-name').textContent='';email.focus();}
$('sign-out').addEventListener('click',logout);
form.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;submit.disabled=true;message.textContent='Signing in…';
 try{
  const configResponse=await fetch('/__/firebase/init.json',{cache:'no-store',redirect:'error'});
  if(!configResponse.ok)throw Error('configuration');const config=await configResponse.json();
  if(config.projectId!==project||config.appId!==app||typeof config.apiKey!=='string'||!config.apiKey)throw Error('configuration');
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(config.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.value.trim(),password:pw.value,returnSecureToken:true}),cache:'no-store',redirect:'error'});
  pw.value='';if(!response.ok)throw Error('authentication');
  const result=await response.json();if(typeof result.idToken!=='string')throw Error('authentication');
  const checked=await fetch('/surya/api/session',{method:'POST',headers:{Authorization:'Bearer '+result.idToken},cache:'no-store',redirect:'error'});
  if(!checked.ok)throw Error('authorization');
  const owner=await checked.json();
  if(owner.role!=='Platform owner'||!Array.isArray(owner.capabilities)||!owner.capabilities.includes('owner-session')||typeof owner.displayName!=='string')throw Error('authorization');
  $('display-name').textContent=owner.displayName;form.reset();message.textContent='';$('login').hidden=true;$('workspace').hidden=false;$('sign-out').focus();
 }catch{message.textContent='Sign-in unavailable. Check your credentials or contact the platform owner.';}
 finally{pw.value='';submit.disabled=false;busy=false;}
});
