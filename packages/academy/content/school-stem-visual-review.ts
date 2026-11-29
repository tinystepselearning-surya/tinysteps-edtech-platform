// Pure geometry for scientific visualisation; identical scale in both axes.
import {triangleSum} from './school-stem-quality-depth.ts';
import {shadowGeometry} from './school-stem-completion-depth.ts';
import type {Lesson} from './school-stem.ts';
type Model=NonNullable<Lesson['model']>;
export function trianglePlot(a:number,b:number){
 const m=triangleSum(a,b);if(!m.valid||m.third===null)return null;
 const rad=Math.PI/180,ac=Math.sin(b*rad)/Math.sin(m.third*rad),x=ac*Math.cos(a*rad),y=ac*Math.sin(a*rad);
 const lo=Math.min(0,1,x),hi=Math.max(0,1,x),scale=Math.min(260/(hi-lo),128/y);
 const dx=(320-(hi-lo)*scale)/2-lo*scale,dy=(180+y*scale)/2;
 return {vertices:[[dx,dy],[dx+scale,dy],[dx+x*scale,dy-y*scale]],third:m.third};
}
export function shadowPlot(distance:number){
 const m=shadowGeometry(distance),scale=7,sourceX=20,sourceY=85;
 return {sourceX,sourceY,objectX:sourceX+distance*scale,screenX:sourceX+m.screenDistance*scale,objectHalf:m.objectHeight*scale/2,shadowHalf:m.shadowHeight*scale/2};
}
export function circuitWirePath(connected:boolean){
 return connected?'M278 110 V150 H42 V104':'M278 110 V150 H130 M90 150 H42 V104';
}
type Review={model:Model;principle:string;limits:string;visualCheck:string};
export const modelReviews:readonly Review[]=[
 {model:'fraction-strip',principle:'Equal partitions of one whole; selected count divided by total.',limits:'A fixed-size whole; no improper fractions in this model.',visualCheck:'Constant strip width, equal cells and count announced.'},
 {model:'simple-circuit',principle:'A working compatible cell and lamp require a complete conducting loop.',limits:'Ideal switch and wires; no resistance, current magnitude or real wiring instructions.',visualCheck:'Disconnected wire is an actual path gap; text names lamp state.'},
 {model:'angle-turn',principle:'Angle between two rays at a common vertex; direction rather than drawn length.',limits:'Unsigned planar opening from 0 to 180 degrees.',visualCheck:'Ray endpoints and arc use the same angle; named angle type.'},
 {model:'breathing-diagram',principle:'Airway branches into lungs; diaphragm changes chest volume.',limits:'Schematic anatomy; no detailed gas exchange or ventilation dynamics.',visualCheck:'Labels and caption distinguish windpipe, bronchi, lungs and diaphragm.'},
 {model:'equation-balance',principle:'Subtract the same quantity from both sides of an equality.',limits:'Positive integer unknown, nonnegative added quantity; no negative weights.',visualCheck:'Balanced beam and explicit expressions on both sides.'},
 {model:'reflection-ray',principle:'Incidence equals reflection measured from surface normal.',limits:'Ideal specular plane mirror; no scattering or intensity.',visualCheck:'Symmetric rays about labelled normal; incident/reflected direction identified in text.'},
 {model:'rectangle-grid',principle:'Fixed perimeter 20, area is product of positive integer sides.',limits:'Only integer side pairs; no arbitrary polygons.',visualCheck:'Equal square cells and textual perimeter/area.'},
 {model:'speed-journey',principle:'Total distance divided by total elapsed time.',limits:'Two fixed distances; stage duration includes any pauses within it; no extra pause.',visualCheck:'Route segments have 2:1 length ratio and labelled stage times.'},
 {model:'number-line-moves',principle:'Signed displacement is final minus initial; direct distance is absolute difference.',limits:'Single direct move, integer endpoints.',visualCheck:'Equal tick spacing, separately labelled start and end.'},
 {model:'data-outlier',principle:'Mean responds to magnitude; median depends on rank.',limits:'Fixed first four observations and one variable largest observation.',visualCheck:'Zero baseline, bar heights proportional to values and numeric summaries.'},
 {model:'fraction-product-grid',principle:'Overlap of selected rows and columns in equal cells represents product.',limits:'One unit rectangle, nonnegative fractions at most one.',visualCheck:'Equal grid cells and numerical overlap count.'},
 {model:'ruler-offset',principle:'Length equals ending minus starting reading.',limits:'Aligned object on a centimetre scale with no calibration error.',visualCheck:'Object endpoints share ruler scale; contrast-safe scale labels.'},
 {model:'shadow-geometry',principle:'Similar triangles give shadow height hD/d.',limits:'Point source, parallel object and screen, distances from source; no diffraction or penumbra.',visualCheck:'Same scale in both axes and rays pass through object endpoints.'},
 {model:'distance-time-graph',principle:'Slope of cumulative distance-time graph gives segment speed; flat means no movement.',limits:'Piecewise constant speed and one pause; not position-time graph.',visualCheck:'Axes in metres and seconds; total matches plotted endpoint.'},
 {model:'factor-array',principle:'Each factor pair multiplies to total count.',limits:'Positive integers 2–48; unordered pairs only.',visualCheck:'Exactly n dots in labelled rows and columns.'},
 {model:'magnetic-poles',principle:'Like poles repel and unlike attract in ideal bar magnet orientation.',limits:'No force magnitude, field line geometry or distance calculation.',visualCheck:'Both poles labelled and arrows show interaction direction.'},
 {model:'water-budget',principle:'Conserve water volume subject to capacity and available supply.',limits:'Fixed 100 L capacity, inflow precedes demand, no leakage except overflow.',visualCheck:'Tank fill follows remaining volume; all budget components text-labelled.'},
 {model:'litmus-reference',principle:'Ideal acidic/basic/neutral references change the two litmus papers as specified.',limits:'Qualitative ideal references; cannot infer exact pH, concentration or safety.',visualCheck:'Colour names shown as text as well as colour.'},
 {model:'moon-phase',principle:'Changing viewing geometry gives approximate visible illuminated fraction.',limits:'Four principal phases outside eclipses; no orbital tilt, distance or location-dependent orientation.',visualCheck:'Disk proportions 0, half, full, half; orientation explicitly schematic.'},
 {model:'triangle-sum',principle:'Nondegenerate Euclidean plane triangles have positive angles summing to 180 degrees.',limits:'Integer angles, no curved-space geometry.',visualCheck:'Uniform fitted coordinates preserve angle shape and keep every vertex in bounds.'},
 {model:'thermal-equilibrium',principle:'Equal masses of the same liquid approach arithmetic mean under ideal energy balance.',limits:'No heat loss, negligible container heat capacity, no phase change; same specific heat.',visualCheck:'Bars share scale and final temperature lies between initial values.'}
];
