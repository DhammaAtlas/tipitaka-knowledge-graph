// Each scene effect owns its teardown. A constructor can throw after adding
// DOM but before returning a ForceGraph handle, so release steps must not
// depend on that handle existing. Continue cleanup after an individual fault.
export function onceSceneTeardown(...steps){
 let disposed=false;
 return ()=>{
  if(disposed)return [];
  disposed=true;
  const errors=[];
  for(const step of steps){try{step();}catch(error){errors.push(error);}}
  return errors;
 };
}
