// Build-time rendering of stable educational and institutional pages only.
// Session workspaces remain interactive client routes, never publication candidates by default.
const stable=new Set(['home','live','jee','neet','foundation','blog','about','results','counselling','resources','exam-guide','revision']);
export function isStaticReviewRoute(id:string){return stable.has(id)||id.startsWith('chapter-')||id.startsWith('subject-')||id.startsWith('concept-')||id.startsWith('solved-');}
