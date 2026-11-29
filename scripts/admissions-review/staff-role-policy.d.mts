export type Role='acquisition'|'central-admissions'|'branch-manager'|'branch-counsellor'|'institution-manager'|'academy-counsellor';
export type Funnel='physical'|'online';
export const roleDefinitions: readonly Readonly<{id:Role;label:string;scope:string;funnel:string}>[];
export const commandMatrix: readonly Readonly<{name:string;roleIds:readonly Role[];availability:string}>[];
export const roles: readonly Role[];
export function isBranchRole(role:string):boolean;
export function validRoleFunnel(role:string,funnel:string):boolean;
export function candidateCommands(role:string):string[];
export const staffAdminPolicy:Readonly<{separateDelegation:true;productionEnabled:false;grantBusinessRoleAdmin:false;hardDeleteEnabled:false}>;
