import 'server-only';
import {get,put} from '@vercel/blob';
import {category,material} from './makito-products';
const path='catalog/settings.json';
export async function settings(){
 const file=await get(path,{access:'private',useCache:false});
 if(!file)return {hiddenGroups:[],hiddenIds:[],fixed:{},version:null};
 const saved=await new Response(file.stream).json();
 return {...saved,version:file.blob.etag};
}
export function visible(policy,p){return !policy.hiddenGroups.includes(category(p))&&!policy.hiddenIds.includes(String(p.ref));}
export function saleTiers(prices,p,v,policy){
 const tiers=prices.get(material(p,v))||prices.get(String(p.ref))||[];
 const fixed=policy.fixed[String(p.ref)];
 return fixed==null?tiers:tiers.map(t=>({...t,cents:fixed}));
}
export async function savePolicy(policy,change){
 const {version,...next}=policy;
 if(change.kind==='finish'){
   next.printing={...next.printing};
   if(change.value===null)delete next.printing[change.id];else next.printing[change.id]=change.value;
 }else if(change.kind==='price'){
   if(change.value===null)delete next.fixed[change.id];else next.fixed[change.id]=change.value;
 }else{
   const key=change.kind==='group'?'hiddenGroups':'hiddenIds';
   next[key]=next[key].filter(id=>id!==change.id);
   if(!change.value)next[key].push(change.id);
 }
 const saved=await put(path,JSON.stringify(next),{access:'private',addRandomSuffix:false,contentType:'application/json',allowOverwrite:!!version,...(version?{ifMatch:version}:{})});
 return {...next,version:saved.etag};
}
