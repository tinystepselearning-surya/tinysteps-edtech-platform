// Emulator rehearsal only. Drain both concurrent requests before fixture cleanup.
export async function verifyConcurrentPair(label, first, second, log=console.log){
 log(`CRM concurrent ${label} start`);
 const results=await Promise.allSettled([Promise.resolve().then(first),Promise.resolve().then(second)]);
 const failures=results.flatMap((result,index)=>result.status==='rejected'?[{index:index+1,error:result.reason}]:[]);
 if(failures.length){
  // Only static operation names and numeric transport codes; never log inputs.
  for(const {index,error} of failures)log(`CRM concurrent ${label} request ${index} failed (code=${Number.isInteger(error?.code)?error.code:'unclassified'})`);
  throw new AggregateError(failures.map(x=>x.error),`CRM concurrent ${label} failed after both requests settled`);
 }
 log(`CRM concurrent ${label} passed`);
 return results.map(x=>x.value);
}
