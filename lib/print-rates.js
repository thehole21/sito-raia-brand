const defaults=[{fee:100,cost:0},{fee:200,cost:0},{fee:250,cost:0}];
export function finishesFor(policy,id){return policy.printing?.[id]??policy.printing?.['*']??defaults;}
