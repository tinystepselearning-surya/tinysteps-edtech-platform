// Exact-anchor integration shared by the live overlay and CRM artifact builder.
import assert from 'node:assert/strict';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Unified video anchor mismatch: '+a.slice(0,90));return s.replace(a,()=>b);};
export function patchUnifiedVideoPortal({html,js,css,video,videoCss}){
 assert.ok(html.includes('id="admin-shell"')&&html.includes('id="admin-navigation"')&&html.includes('id="workspace"')&&html.includes('/surya/crm/crm.js'),'Not the unified CRM administration shell');
 assert.ok(video.startsWith('<section id="video-library"')&&video.endsWith('</section>'));
 assert.ok(js.startsWith("import {mountSearch} from '/surya/portal.js';"),'Unknown CRM entrypoint');
 assert.ok(!js.includes('mountVideos'),'Video integration already present');
 assert.equal(html.includes('id="video-library"'),html.includes('<section id="video-library"'),'Unexpected existing video markup');
 const section=video.replace('<section id="video-library"','<section id="video-library" hidden');
 if(html.includes('id="video-library"'))html=once(html,video,section);
 else html=once(html,'<section id="search-intelligence"',section+'<section id="search-intelligence"');
 const navEnd='data-view="search"';
 // Existing link is preserved; insert a sibling before it rather than rewriting CRM navigation.
 const idx=html.indexOf(navEnd),anchor=html.lastIndexOf('<a ',idx);
 assert.ok(idx>=0&&anchor>=0&&html.slice(anchor,idx).includes('/surya/#search-intelligence'));
 html=html.slice(0,anchor)+'<a href="/surya/#video-library" data-view="videos"><span>Videos</span></a>'+html.slice(anchor);
 js=once(js,"import {mountSearch} from '/surya/portal.js';","import {mountSearch,mountVideos} from '/surya/portal.js';");
 js=once(js,"search:by('search-intelligence')","search:by('search-intelligence'),videos:by('video-library')");
 js=once(js,"search:'/surya/#search-intelligence'","search:'/surya/#search-intelligence',videos:'/surya/#video-library'");
 js=once(js,"location.hash==='#search-intelligence'?'search':'overview'","location.hash==='#search-intelligence'?'search':location.hash==='#video-library'?'videos':'overview'");
 js=once(js,"search:'Search intelligence'","search:'Search intelligence',videos:'Videos'");
 js=once(js,"const commandCentre=createCommandCentre();","const commandCentre=createCommandCentre();\nconst videoSession=mountVideos();");
 js=once(js,"function clearSession(){reviewShell.leave();","function clearSession(){videoSession.leave();reviewShell.leave();");
 js=once(js,"acceptSession(await api('login',{idToken:token}));","acceptSession(await api('login',{idToken:token}));videoSession.enter(token);");
 if(!css.includes('#video-library{'))css+='\n'+videoCss;
 return {html,js,css};
}
