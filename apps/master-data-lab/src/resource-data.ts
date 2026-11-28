import {allDrafts,initialDrafts,openingDrafts,secondDrafts,thirdDrafts} from './draft-inventory';
import historical from '../../../packages/academy/knowledge/jee-main-2026-reference.json';
import {validateReference,type Reference} from '../../../packages/academy/knowledge/registry';
import {ContentLibrary,type DraftInput} from '../../../packages/academy/content/library';
import {buildResourceDirectory} from '../../../packages/academy/resources/directory';
const reference=validateReference(historical as Reference);
const library=new ContentLibrary(reference,validateReference);
for(const d of allDrafts)library.create(d,{id:'directory-author',role:'author',subjects:['mathematics','physics','chemistry']});
export const draftResources=buildResourceDirectory(reference,library.snapshot().latest as DraftInput[]);
