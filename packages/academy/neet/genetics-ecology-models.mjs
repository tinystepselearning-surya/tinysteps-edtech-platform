// Idealised single-locus models; no medical predictions.
export function monohybridCross(first,second){
 const valid=['AA','Aa','aa'];if(!valid.includes(first)||!valid.includes(second))throw RangeError('Use AA, Aa or aa');
 const cells=[...first].map(a=>[...second].map(b=>[a,b].sort().join('')));
 const counts={AA:0,Aa:0,aa:0};for(const row of cells)for(const genotype of row)counts[genotype]++;
 return {cells,counts,dominantPhenotype:counts.AA+counts.Aa,recessivePhenotype:counts.aa};
}
export function hardyWeinberg(q){
 if(typeof q!=='number'||!Number.isFinite(q)||q<0||q>1)throw RangeError('Allele frequency must be between zero and one');
 const p=1-q;return {p,q,AA:p*p,Aa:2*p*q,aa:q*q};
}
export function populationBalance(initial,births,deaths,immigration,emigration){
 const v=[initial,births,deaths,immigration,emigration];if(!v.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))throw RangeError('Use bounded non-negative integer counts');
 const final=initial+births-deaths+immigration-emigration;if(final<0)throw RangeError('Final population cannot be negative');return {final,netChange:final-initial};
}
