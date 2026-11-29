import {useState} from 'react';
const steps=[
 {title:'Identify the network',expression:'C₁ = 4 μF, C₂ = 12 μF, V = 20 V',explanation:'The capacitors are in series, so the equivalent capacitance is smaller than either individual value.'},
 {title:'Calculate equivalent capacitance',expression:'Cₑq = (4 × 12) / (4 + 12) = 3 μF',explanation:'For two ideal series capacitors, reciprocal capacitances add.'},
 {title:'Use the energy equation',expression:'U = ½ Cₑq V²',explanation:'The battery voltage is across the equivalent network, not across each capacitor separately.'},
 {title:'Substitute and check units',expression:'U = ½ × 3 × 20² = 600 μJ',explanation:'Microfarads multiplied by volts squared give microjoules. The stored energy is 600 μJ.'}
] as const;
export function CapacitorSolutionSteps(){
 const [step,setStep]=useState(0);
 return <section className="solution-walkthrough" aria-label="Step-by-step capacitor solution"><h3>Follow the reasoning, one step at a time</h3><progress aria-label="Worked solution steps" value={step+1} max={steps.length}/><p>Step {step+1} of {steps.length}</p><div className="solution-step" key={step}><h4>{steps[step].title}</h4><p className="solution-expression">{steps[step].expression}</p><p>{steps[step].explanation}</p></div><div className="solution-step-actions"><button type="button" disabled={step===0} onClick={()=>setStep(s=>s-1)}>Previous solution step</button><button type="button" disabled={step===steps.length-1} onClick={()=>setStep(s=>s+1)}>Next solution step</button><button type="button" onClick={()=>setStep(0)}>Restart walkthrough</button></div></section>;
}
