import 'server-only';
import { makitoToken } from './makito-api';

let list, expires=0, pending;
async function load() {
  const result = await fetch('https://apis.makito.es/price-list/files?format=JSON',{
    headers:{Authorization:'Bearer '+await makitoToken()},cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(!result.ok) throw Error('listino');
  const data=await result.json();
  const prices=new Map();
  for(const row of data.priceList){
    const base=Number(row.baseQuantity);
    if(row.currency!=='EUR' || !(base>0)) continue;
    const tiers=[];
    for(const scale of row.scales || []){
      const cost=Number(scale.amount)/base;
      const min=Number(scale.quantity);
      if(!Number.isFinite(cost)||cost<=0||!Number.isInteger(min)||min<1)continue;
      const markedUp = Math.max(1, Math.round(cost * 150 + 1e-8));
      const cents = cost <= 0.49 ? Math.min(49, markedUp) : markedUp;
      tiers.push({min,cents});
    }
    if(tiers.length)prices.set(String(row.material),tiers.sort((a,b)=>a.min-b.min));
  }
  list=prices; expires=Date.now()+3600000;
  return list;
}
export async function retailPrices(){
  if(list && Date.now()<expires)return list;
  pending ||= load().finally(()=>{pending=null;});
  try{return await pending;}catch{return list || new Map();}
}
