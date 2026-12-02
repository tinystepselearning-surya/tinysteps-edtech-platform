// Prints a proposed read-only plan; no API calls or credentials.
import {reportingPlan} from '../packages/analytics/ga01-reporting.mjs';
console.log(JSON.stringify({mode:'CONFIGURATION_ONLY_NO_DATA',platforms:['academy','admissions'].map(reportingPlan)},null,2));
