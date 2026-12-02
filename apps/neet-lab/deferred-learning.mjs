// Public student release only: keep the academic data and timed-test engine out of the initial route.
const sections=[
 {id:'biology-library',headingId:'library-title',title:'Biology learning library',description:'Explore chapter lessons, scientific models and practice questions.',label:'Open Biology learning library',load:()=>import('./library.mjs')},
 {id:'neet-test-centre',headingId:'test-centre-title',title:'NEET Test Centre',description:'Configure free practice and receive immediate feedback.',label:'Open NEET Test Centre',load:()=>import('./test-centre.mjs')}
];
function mount(){
 let disposed=false;
 const state=new Map(),cleanup=[];
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 function placeholder(item,root,error=false){
  const heading=node('h2',item.title);heading.id=item.headingId;
  const description=node('p',item.description);
  const button=node('button',error?'Retry '+item.title:item.label);button.type='button';
  button.addEventListener('click',()=>void activate(item,true));
  root.replaceChildren(heading,description,button);
  if(error){const message=node('p','Unable to load this resource. Please retry.');message.setAttribute('role','alert');root.append(message);}
 }
 async function activate(item,focus=false){
  const entry=state.get(item.id);if(disposed||!entry||entry.loaded||entry.pending)return;
  const root=entry.root;entry.pending=true;
  const heading=node('h2',item.title);heading.id=item.headingId;
  const status=node('p','Loading '+item.title+'…');status.setAttribute('role','status');root.replaceChildren(heading,status);
  root.setAttribute('aria-busy','true');
  try{
   const module=await item.load();
   if(disposed||!root.isConnected)return;
   root.replaceChildren();const dispose=module.mount();
   if(typeof dispose==='function')cleanup.push(dispose);
   entry.loaded=true;
   if(focus){const h=document.getElementById(item.headingId);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
  }catch{
   if(!disposed&&root.isConnected)placeholder(item,root,true);
  }finally{entry.pending=false;root.removeAttribute('aria-busy');}
 }
 for(const item of sections){const root=document.getElementById(item.id);if(!root)throw Error('Missing deferred NEET section '+item.id);state.set(item.id,{root,pending:false,loaded:false});placeholder(item,root);}
 function activateHash(hash){const item=sections.find(s=>'#'+s.id===hash);if(item)void activate(item);}
 function click(event){const a=event.target instanceof Element?event.target.closest('a[href^="#"]'):null;if(a)activateHash(a.hash);}
 function hash(){activateHash(location.hash);}
 document.addEventListener('click',click);window.addEventListener('hashchange',hash);hash();
 return ()=>{disposed=true;document.removeEventListener('click',click);window.removeEventListener('hashchange',hash);for(const dispose of cleanup.reverse())dispose();};
}
if(window.__academyShell)window.__academyShell.register('neet',mount);else mount();
