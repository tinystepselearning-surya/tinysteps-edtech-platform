// W06d.2 review-only catalogue, derived from G1c. Never a runtime authorization grant.
// Parity checked against the authoritative G1c review manifest in CI.
export const roleDefinitions=Object.freeze([
  {
    "id": "acquisition",
    "scope": "tenant-organisation",
    "funnel": "physical-or-online",
    "label": "Acquisition executive"
  },
  {
    "id": "central-admissions",
    "scope": "delegated-organisation",
    "funnel": "explicit-delegation",
    "label": "Central admissions"
  },
  {
    "id": "branch-manager",
    "scope": "exact-campus",
    "funnel": "physical",
    "label": "Branch manager"
  },
  {
    "id": "branch-counsellor",
    "scope": "assigned-case-and-campus",
    "funnel": "physical",
    "label": "Branch counsellor"
  },
  {
    "id": "institution-manager",
    "scope": "delegated-organisation",
    "funnel": "physical",
    "label": "Institution manager"
  },
  {
    "id": "academy-counsellor",
    "scope": "assigned-online-case-and-partner-delegation",
    "funnel": "online",
    "label": "Academy counsellor"
  }
].map(x=>Object.freeze(x)));
export const commandMatrix=Object.freeze([
  {
    "name": "intakeInquiry",
    "roleIds": [
      "acquisition"
    ],
    "availability": "held"
  },
  {
    "name": "qualifyLead",
    "roleIds": [
      "acquisition"
    ],
    "availability": "held"
  },
  {
    "name": "openCase",
    "roleIds": [
      "central-admissions"
    ],
    "availability": "held"
  },
  {
    "name": "assignCase",
    "roleIds": [
      "central-admissions",
      "branch-manager",
      "institution-manager"
    ],
    "availability": "held"
  },
  {
    "name": "recordRecommendation",
    "roleIds": [
      "central-admissions",
      "branch-counsellor",
      "academy-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "transitionCase",
    "roleIds": [
      "central-admissions",
      "branch-counsellor",
      "academy-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "scheduleTask",
    "roleIds": [
      "central-admissions",
      "branch-counsellor",
      "academy-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "completeTask",
    "roleIds": [
      "central-admissions",
      "branch-counsellor",
      "academy-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "requestVisit",
    "roleIds": [
      "central-admissions",
      "branch-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "submitApplication",
    "roleIds": [
      "central-admissions",
      "branch-counsellor"
    ],
    "availability": "held"
  },
  {
    "name": "requestReferral",
    "roleIds": [
      "central-admissions",
      "branch-counsellor",
      "academy-counsellor"
    ],
    "availability": "held"
  }
].map(x=>Object.freeze({...x,roleIds:Object.freeze(x.roleIds)})));
export const roles=Object.freeze(roleDefinitions.map(x=>x.id));
export const isBranchRole=role=>role==='branch-manager'||role==='branch-counsellor';
export function validRoleFunnel(role,funnel){
 return roles.includes(role)&&['physical','online'].includes(funnel)&&(role==='academy-counsellor'?funnel==='online':(isBranchRole(role)||role==='institution-manager')?funnel==='physical':true);
}
export function candidateCommands(role){
 return commandMatrix.filter(c=>c.roleIds.includes(role)).map(c=>c.name);
}
// No business role confers staff administration, privacy custody, or production execution.
export const staffAdminPolicy=Object.freeze({separateDelegation:true,productionEnabled:false,grantBusinessRoleAdmin:false,hardDeleteEnabled:false});
