import {session} from '@/lib/demo-auth';
import {makitoDemoEnabled} from '@/lib/makito-demo';
import {products,category,material} from '@/lib/makito-products';
import {retailPrices,purchaseCost} from '@/lib/makito-prices';
import {settings,savePolicy} from '@/lib/catalog-policy';
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export const maxDuration=60;
let summaryRequest;
let expiresAt=0;
function catalogSummary(){
 if(!summaryRequest||Date.now()>=expiresAt){
   expiresAt=Date.now()+60000;
   summaryRequest=products().then(all=>all.map(p=>({id:String(p.ref),ref:p.web_reference,name:p.name,type:p.type,category:category(p)}))).catch(error=>{summaryRequest=null;throw error;});
 }
 return summaryRequest;
}
export async function GET(req){
 if(!makitoDemoEnabled()||!await session())return reply({},403);

 const id=new URL(req.url).searchParams.get('id');
 if(!id){const [items,policy]=await Promise.all([catalogSummary(),settings()]);return reply({items,policy});}
 const all=await products();
 const p=all.find(p=>String(p.ref)===id);if(!p)return reply({},404);
 const prices=await retailPrices();
 return reply({variants:(p.variants||[]).map(v=>{
 const code=material(p,v),key=prices.has(code)?code:String(p.ref);
 return {label:v.variant_reference,tiers:(prices.get(key)||[]).map(t=>({...t,cost:purchaseCost(key,t.min)*100}))};
 })});
}
export async function POST(req){
 if(!makitoDemoEnabled()||!await session()||req.headers.get('origin')!==new URL(req.url).origin)return reply({},403);
 const change=await req.json().catch(()=>null);
 if(!change||!['group','item','price','finish'].includes(change.kind))return reply({},400);
 if(change.kind==='finish'){
   if(change.value!==null && (!Array.isArray(change.value)||change.value.length!==3||!change.value.every(x=>x && ['fee','cost'].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0&&x[k]<=10000000))))return reply({},400);
 }else if(change.kind==='price'?(change.value!==null&&(!Number.isSafeInteger(change.value)||change.value<1||change.value>10000000)):typeof change.value!=='boolean')return reply({},400);
 const [policy,all]=await Promise.all([settings(),products()]);
 if(!(change.kind==='finish'&&change.id==='*')&&!all.some(p=>(change.kind==='group'?category(p):String(p.ref))===change.id))return reply({},404);
 if(change.version!==policy.version)return reply({error:'Il catalogo è cambiato. Ricarica prima di salvare.'},409);
 try{return reply(await savePolicy(policy,change));}catch{return reply({error:'Salvataggio non completato. Ricarica e riprova.'},409);}
}