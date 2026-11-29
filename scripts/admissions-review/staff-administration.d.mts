import type {Role,Funnel} from './staff-role-policy.mjs';
export type Scope={tenant:string;organisation:string};
export type Person=Scope&{personId:string;kind:'adult';displayName:string;status:'active'|'suspended'|'archived';revision:number};
export type Assignment=Scope&{id:string;personId:string;role:Role;campus:string|null;funnel:Funnel;startAt:string;endAt:string|null};
export type Snapshot={people:Person[];loginPlans:{id:string;personId:string;state:'invite-pending'|'sample-active'|'disabled'|'archived'}[];memberships:(Scope&{id:string;personId:string;state:'active'|'inactive';startAt:string;endAt:string|null})[];assignments:Assignment[];audit:{actor:string;scope:Scope;action:string;entityReference:string;revision:number;occurredAt:string}[];productionAuthorized:false};
type Admin=Scope&{id:string;active:boolean;revision:number};
type Campus=Scope&{id:string};
type Target={personId:string;expectedRevision:number};
type Command={version:1;key:string}&({action:'create';displayName:string}|({action:'rename';displayName:string}&Target)|({action:'map';role:Role;campus:string|null;funnel:Funnel}&Target)|({action:'unmap';assignmentId:string}&Target)|({action:'activate'|'suspend'|'restore'|'archive'}&Target));
export class StaffAdministrationExperiment{
 constructor(admins:readonly Admin[],campuses:readonly Campus[],now:string);
 execute(id:string,rev:number,now:string,input:Command):{personId:string;revision:number;productionAuthorized:false};
 list(id:string,rev:number):Snapshot;
 accessForReview(id:string,rev:number,personId:string):Assignment[];
 revokeForTest(id:string):void;
}
export {roles} from './staff-role-policy.mjs';
