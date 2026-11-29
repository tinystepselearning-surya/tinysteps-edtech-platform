// Isolated offline AP EAPCET draft; never an approval or deployment authority.
export function planApPractice(config, stream, {mode='full', chapterId, limit}={}) {
  if(config.exam!=='ap-eapcet'||config.baselineCycle!==2026||!Object.hasOwn(config.streams,stream)) throw Error('Invalid AP examination or stream');
  if(!['full','chapter','speed'].includes(mode)) throw Error('Invalid mode');
  const quotas=config.streams[stream];
  const chapters=new Map(config.chapters.map(c=>[c.id,c]));
  if(chapters.size!==config.chapters.length) throw Error('Duplicate chapter');
  const seen=new Set();
  for(const q of config.questions){
    if(seen.has(q.id)||!chapters.has(q.chapterId)||q.type!=='single-correct-mcq'||q.options.length!==4||new Set(q.options).size!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3||!q.solution.trim()) throw Error('Invalid AP draft question');
    seen.add(q.id);
  }
  const pool=config.questions.filter(q=>chapters.get(q.chapterId).streams.includes(stream)&&Object.hasOwn(quotas,chapters.get(q.chapterId).subject)).sort((a,b)=>a.id.localeCompare(b.id));
  let requested, selected, cells;
  if(mode==='full'){
    if(chapterId!==undefined||limit!==undefined) throw Error('Full mock uses fixed quotas');
    cells=Object.entries(quotas).map(([subject,count])=>({subject,requested:count,available:pool.filter(q=>chapters.get(q.chapterId).subject===subject).length}));
    selected=cells.flatMap(c=>pool.filter(q=>chapters.get(q.chapterId).subject===c.subject).slice(0,c.requested));
    requested=160;
  }else{
    if(!Number.isInteger(limit)||limit<1||limit>30) throw Error('Practice limit must be 1–30');
    if(mode==='chapter'&&(!chapters.has(chapterId)||!chapters.get(chapterId).streams.includes(stream))) throw Error('Chapter outside stream');
    if(mode==='speed'&&chapterId!==undefined) throw Error('Speed practice has no chapter filter');
    const eligible=mode==='chapter'?pool.filter(q=>q.chapterId===chapterId):pool;
    requested=limit;selected=eligible.slice(0,limit);cells=[];
  }
  const quotaComplete=selected.length===requested;
  const complete=quotaComplete&&(mode!=='full'||config.syllabusComplete===true);
  return {mode,stream,requested,available:selected.length,missing:requested-selected.length,quotaComplete,complete,cells,durationSeconds:mode==='full'?10800:Math.ceil(requested*67.5),items:mode==='full'&&!complete?[]:structuredClone(selected),publicationReady:false};
}
export function scoreApPractice(items, responses){
  if(!Array.isArray(responses)||responses.length!==items.length)throw Error('Response length mismatch');
  let correct=0,incorrect=0,unanswered=0;
  items.forEach((q,i)=>{const a=responses[i];if(a===null){unanswered++;return;}if(!Number.isInteger(a)||a<0||a>3)throw Error('Invalid response');if(a===q.answer)correct++;else incorrect++;});
  return {correct,incorrect,unanswered,marks:correct,maxMarks:items.length};
}
