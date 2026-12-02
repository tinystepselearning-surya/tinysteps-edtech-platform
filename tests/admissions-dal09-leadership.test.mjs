import test from 'node:test';
import assert from 'node:assert/strict';
import {founderSnapshot,mediaBriefs,approveLeadershipProfile,checkedLeadershipProfile,approveLeadershipMedia,checkedLeadershipMedia} from '../scripts/admissions-dal09-leadership.mjs';
import {drafts,leadership,leadershipMedia,renderPreview} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle} from '../scripts/admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from '../scripts/admissions-dal05-workflow.mjs';
import {planEditorialCandidate} from '../scripts/admissions-dal06-release.mjs';
const asOf='2026-12-02',actor={role:'founder',id:'fixture-author'},author={id:'fixture-author',name:'Synthetic Test Author',designation:'Test designation',bio:'Synthetic test biography',slug:'fixture-author',approved:true,approvedAt:asOf};
const profile={authorId:author.id,name:author.name,designation:author.designation,bio:author.bio,slug:author.slug,areas:['Study planning'],references:[{url:'https://sriraama.in/about-us/',checkedOn:asOf}],socialProfiles:[]};
const media={slug:'test-interview',kind:'interview',authorId:author.id,title:'Synthetic interview',summary:'Fixture transcript only',recordedOn:asOf,transcript:[{speaker:'Fixture',text:'Synthetic response <script>not executable</script>'}],recording:null,references:[{url:'https://ies.ed.gov/ncee/wwc/PracticeGuide/1',checkedOn:asOf}],rightsConfirmed:true,participantConsentConfirmed:true};
const approveP=()=>approveLeadershipProfile(profile,author,actor,{asOf,confirmIdentity:true});
const approveM=p=>approveLeadershipMedia(media,p,author,actor,{asOf,confirmTranscript:true});
function article(){let r=createEditorialRecord(drafts[0],evidenceByArticle[drafts[0].slug]);const go=(action,role,extra={})=>r=transition(r,{action,...extra},{id:role==='founder'?'fixture-author':'fixture-'+role,role},{expectedVersion:r.version,asOf});go('assign-author','platform-admin',{author});go('submit','platform-admin',{note:'Fixture review',confirmEvidence:true});go('approve','founder',{confirmAttribution:true});go('prepare-release','platform-admin');return r;}
test('leadership preview uses sourced identity but does not attribute articles or invent multimedia',()=>{
 const p=renderPreview(leadership),m=renderPreview(leadershipMedia);
 assert.ok(p.includes(founderSnapshot.name)&&p.includes(founderSnapshot.source));assert.match(p,/profile approval pending/);
 assert.equal(mediaBriefs.length,3);assert.match(m,/No interview, video or seminar has been approved or recorded/);assert.match(m,/noindex,nofollow,noarchive/);
});
test('profiles and media require explicit approval, identity binding, sources and rights',()=>{
 assert.throws(()=>approveLeadershipProfile(profile,author,actor,{asOf}),/Explicit assigned founder/);
 assert.throws(()=>approveLeadershipProfile({...profile,name:'Different person'},author,actor,{asOf,confirmIdentity:true}),/does not match/);
 assert.throws(()=>approveLeadershipProfile({...profile,socialProfiles:[{url:'https://example.com/',checkedOn:asOf}]},author,actor,{asOf,confirmIdentity:true}),/social profile/);
 const p=approveP();assert.deepEqual(checkedLeadershipProfile(p,author,asOf),profile);
 const changed=structuredClone(p);changed.record.bio='Changed';assert.throws(()=>checkedLeadershipProfile(changed,author,asOf),/changed approval/);
 for(const bad of [{...media,rightsConfirmed:false},{...media,participantConsentConfirmed:false},{...media,transcript:[]},{...media,kind:'video'}])assert.throws(()=>approveLeadershipMedia(bad,p,author,actor,{asOf,confirmTranscript:true}));
 const m=approveM(p);assert.deepEqual(checkedLeadershipMedia(m,p,author,asOf),media);
 assert.throws(()=>checkedLeadershipMedia(m,p,author,'2026-12-01'),/approval record/);
});
test('only approved media reaches isolated candidate planner, with visible transcript and linked author',()=>{
 const r=article(),p=approveP(),m=approveM(p);
 assert.throws(()=>planEditorialCandidate([r],{asOf,leadershipMedia:[m]}),/Approved leadership profile/);
 assert.throws(()=>planEditorialCandidate([],{asOf,leadershipProfiles:[p]}),/require an approved author article/);
 const result=planEditorialCandidate([r],{asOf,leadershipProfiles:[p],leadershipMedia:[m]});
 assert.equal(result.routes.length,5);
 const path='/sri-raama/leadership/fixture-author/media/test-interview/',f=result.files.find(x=>x.path===path.slice(1)+'index.html');
 assert.ok(f);assert.match(f.html,/Transcript/);assert.match(f.html,/&lt;script&gt;not executable/);
 assert.ok(f.html.includes('href="/sri-raama/leadership/fixture-author/"'));
 assert.ok(result.files.find(x=>x.path==='sri-raama/leadership/fixture-author/index.html').html.includes(path));
 assert.doesNotMatch(f.html,/VideoObject|<iframe/);
 assert.equal(result.measurementCatalogue.length,1);
});
