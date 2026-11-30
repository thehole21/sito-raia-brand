import 'server-only';
import { makitoToken } from './makito-api';

let costs=new Map();
export function purchaseCost(key,min){return costs.get(key)?.get(min);}
let list, expires=0, pending;
async function load() {
  const result = await fetch('https://apis.makito.es/price-list/files?format=JSON',{
    headers:{Authorization:'Bearer '+await makitoToken()},cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(!result.ok) throw Error('listino');
  const data=await result.json();
  const prices=new Map(), incomingCosts=new Map();
  for(const row of data.priceList){
    const base=Number(row.baseQuantity);
    if(row.currency!=='EUR' || !(base>0)) continue;
    const tiers=[], scaleCosts=new Map();
    for(const scale of row.scales || []){
      const cost=Number(scale.amount)/base;
      const min=Number(scale.quantity);
      if(!Number.isFinite(cost)||cost<=0||!Number.isInteger(min)||min<1)continue;
      const markedUp = Math.max(1, Math.round(cost * 150 + 1e-8));
      const minimumMarginPrice = Math.ceil(Number((cost * 100).toFixed(10))) + 25;
      const cents = cost < 1 ? Math.max(markedUp, minimumMarginPrice) : markedUp;
      scaleCosts.set(min,cost);
      tiers.push({min,cents});
    }
    incomingCosts.set(String(row.material),scaleCosts);
    if(tiers.length)prices.set(String(row.material),tiers.sort((a,b)=>a.min-b.min));
  }
  costs=incomingCosts;list=prices; expires=Date.now()+3600000;
  return list;
}
export async function retailPrices(){
  if(list && Date.now()<expires)return list;
  pending ||= load().finally(()=>{pending=null;});
  try{return await pending;}catch{return list || new Map();}
}
