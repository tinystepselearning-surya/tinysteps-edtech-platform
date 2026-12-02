import type {BiologyLab} from './neet-scenarios.ts';
import type {ExamLab} from './exam-practice.ts';
export const neetBiologySource={year:2026,authority:'NMC / UGMEB',date:'2025-12-22',url:'https://nmc.org.in/whats-new/download/920'} as const;
type Mapping={status:'topic-linked'|'supplementary';unit:string;note:string};
export const neetBiologyMapping:Record<BiologyLab,Mapping>={
 'cell-structure':{status:'topic-linked',unit:'Unit 3',note:'Plant and animal cells; organelle structure and function.'},
 'membrane-transport':{status:'topic-linked',unit:'Unit 3',note:'Cell membrane is listed; this diffusion exercise supports the topic.'},
 mitosis:{status:'topic-linked',unit:'Unit 3',note:'Cell cycle and mitosis.'},meiosis:{status:'topic-linked',unit:'Unit 3',note:'Meiosis and significance.'},
 'mendelian-genetics':{status:'topic-linked',unit:'Unit 7',note:'Mendelian inheritance.'},
 circulation:{status:'topic-linked',unit:'Unit 5',note:'Double circulation and cardiac output.'},respiration:{status:'topic-linked',unit:'Unit 5',note:'Human breathing mechanism.'},
 digestion:{status:'supplementary',unit:'Unit 5',note:'Human digestion is not explicitly listed in this human physiology unit; retained as supplementary learning.'},
 excretion:{status:'topic-linked',unit:'Unit 5',note:'Urine formation and excretory system.'},'neural-coordination':{status:'topic-linked',unit:'Unit 5',note:'Nerve impulse generation and conduction.'},
 photosynthesis:{status:'topic-linked',unit:'Unit 4',note:'Factors affecting photosynthesis.'},
 transpiration:{status:'supplementary',unit:'Unit 4',note:'Standalone transpiration topic not explicitly listed in this plant physiology unit.'},
 'plant-transport':{status:'supplementary',unit:'Unit 4',note:'Standalone transport chapter not explicitly listed; related plant anatomy is in Unit 2.'},
 'population-ecology':{status:'topic-linked',unit:'Unit 10',note:'Population growth attributes.'},
 'natural-selection':{status:'topic-linked',unit:'Unit 7',note:'Natural selection and evolution.'}
};
export function biologyMapping(lab:ExamLab):Mapping|undefined{return Object.prototype.hasOwnProperty.call(neetBiologyMapping,lab)?neetBiologyMapping[lab as BiologyLab]:undefined;}
