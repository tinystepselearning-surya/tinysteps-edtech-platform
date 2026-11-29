// Draft inventory derived from showcase blob 3d275cb126eb93936ae2b138dcd83104b49beeb4; NOT verified institutional data.
export type Campus={id:string;slug:string;name:string;mode:string;area:string;address:string};
export type Partner={id:string;slug:string;name:string;campuses:readonly Campus[];status:'draft'};
export const partners:readonly Partner[]=[{id:'partner-sri-rama',slug:'sri-rama',name:'Sri Raama Educational Institutions',status:'draft',campuses:[
  {
    "id": "campus-kukatpally",
    "slug": "kukatpally",
    "name": "Kukatpally Day Campus",
    "mode": "Day campus",
    "area": "Vivek Nagar, Kukatpally",
    "address": "H.No. 12-6-2/272/1F, 2F, 3F"
  },
  {
    "id": "campus-nizampet",
    "slug": "nizampet",
    "name": "Nizampet Day & Semi Residential Campus",
    "mode": "Day & semi residential",
    "area": "Mitra Hills, Nizampet",
    "address": "Plot 197, High Tension Line Road"
  },
  {
    "id": "campus-mehdipatnam",
    "slug": "mehdipatnam",
    "name": "Mehdipatnam Day Campus",
    "mode": "Day campus",
    "area": "Opposite Mehdipatnam Bus Depot",
    "address": "H.No. 12-2-830/7/A/1"
  },
  {
    "id": "campus-miyapur-ac",
    "slug": "miyapur-ac",
    "name": "Miyapur A/C Residential Campus",
    "mode": "A/C residential",
    "area": "Mathrusree Nagar, Miyapur",
    "address": "Plots 130–131, Gate 3, beside Bajaj Electronics"
  },
  {
    "id": "campus-gokul-non-ac",
    "slug": "gokul-non-ac",
    "name": "Gokul Boys Non-A/C Residential Campus",
    "mode": "Boys · non-A/C",
    "area": "Venkata Ramana Colony, Kukatpally",
    "address": "5/614, Venkata Ramana Colony"
  },
  {
    "id": "campus-gokul-ac",
    "slug": "gokul-ac",
    "name": "Gokul Boys A/C Residential Campus",
    "mode": "Boys · A/C",
    "area": "Venkata Ramana Colony, Kukatpally",
    "address": "5/614, Venkata Ramana Colony"
  },
  {
    "id": "campus-gokul-semi-ac",
    "slug": "gokul-semi-ac",
    "name": "Gokul Boys Semi-A/C Residential Campus",
    "mode": "Boys · semi-A/C",
    "area": "Venkata Ramana Colony, Kukatpally",
    "address": "5/614, Venkata Ramana Colony"
  },
  {
    "id": "campus-miyapur-girls",
    "slug": "miyapur-girls",
    "name": "Miyapur Girls Semi-A/C & Non-A/C Residential Campus",
    "mode": "Girls · semi-A/C & non-A/C",
    "area": "Calvary Road, Miyapur",
    "address": "Plots 966–967, Gate 3, Road 7"
  },
  {
    "id": "campus-gudimalkapur",
    "slug": "gudimalkapur",
    "name": "Gudimalkapur Day Campus",
    "mode": "Day campus",
    "area": "SBI Colony, Gudimalkapur",
    "address": "12-2-417/6/B, Mehdipatnam Road, near City Union Bank"
  }
]}];
export const pathways=[{slug:'mpc',name:'MPC',description:'Mathematics, Physics and Chemistry: explore engineering and science pathways.'},{slug:'bipc',name:'BiPC',description:'Biology, Physics and Chemistry: explore life science and medical pathways.'},{slug:'jee',name:'IIT-JEE',description:'Explore preparation for engineering entrance examinations.'},{slug:'neet',name:'NEET-UG',description:'Explore preparation for undergraduate medical entrance examinations.'},{slug:'tg-eapcet',name:'TG EAPCET',description:'Explore Telangana entrance examination pathways.'}] as const;
export type Page={path:string;title:string;description:string;kind:'home'|'institution'|'directory'|'campus'|'programme'|'programmes'|'guidance';partner?:Partner;campus?:Campus;programme?:typeof pathways[number]};
export function buildPages(registry:readonly Partner[]):Page[]{
 const pages:Page[]=[{path:'/',title:'Find the right academic pathway.',description:'Explore institutional admissions and academic pathways with Tiny Steps.',kind:'home'}];
 const seen=new Set<string>(); const ids=new Set<string>(); const valid=(v:string)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
 for(const p of registry){
  if(!valid(p.slug)||seen.has(p.slug)||ids.has(p.id)||p.status!=='draft')throw Error('Invalid or duplicate draft partner');
  seen.add(p.slug);ids.add(p.id);
  const prefix='/'+p.slug+'/';
  pages.push({path:prefix,title:p.name+' — Admissions',description:'Explore campus choices and academic pathways for '+p.name+'.',kind:'institution',partner:p},
  {path:prefix+'campuses/',title:'Explore '+p.name+' campuses',description:'Compare draft campus locations and study formats for '+p.name+'.',kind:'directory',partner:p},
  {path:prefix+'programmes/',title:'Explore academic pathways | '+p.name,description:'Compare possible intermediate and entrance preparation pathways for '+p.name+'.',kind:'programmes',partner:p},
  {path:prefix+'apply/',title:'Plan your admission journey | '+p.name,description:'Review questions for an admissions conversation with '+p.name+'. No applications are accepted in this preview.',kind:'guidance',partner:p});
  const local=new Set<string>();
  for(const c of p.campuses){
   if(!valid(c.slug)||local.has(c.slug)||ids.has(c.id))throw Error('Invalid or duplicate campus');
   local.add(c.slug);ids.add(c.id);
   pages.push({path:prefix+'campuses/'+c.slug+'/',title:c.name+' | '+p.name,description:'Review the draft '+c.name+' profile in '+c.area+' for '+p.name+'. Details require institutional verification.',kind:'campus',partner:p,campus:c});
  }
  for(const programme of pathways)pages.push({path:prefix+'programmes/'+programme.slug+'/',title:programme.name+' | '+p.name+' admissions review',description:programme.description+' Review proposed pathways for '+p.name+'; availability is not confirmed.',kind:'programme',partner:p,programme});
 }
 return pages;
}
export const pages=buildPages(partners);
export function resolvePage(path:string):Page|undefined{
 if(!path.startsWith('/')||path.includes('..')||path.includes('//'))return undefined;
 return pages.find(p=>p.path===(path.endsWith('/')?path:path+'/'));
}
