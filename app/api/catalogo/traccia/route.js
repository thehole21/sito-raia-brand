import {office} from '@/lib/demo-office';
import {makitoDemoEnabled} from '@/lib/makito-demo';
export async function POST(req){
 if(!makitoDemoEnabled())return new Response(null,{status:404});
 const data=await req.json().catch(()=>null);
 if(!/^(?:R-[0-9A-F]{12}|RAIA-[0-9A-F]{32})$/.test(data?.code))return new Response(null,{status:404});
 try{const r=await office('lookup',{code:data.code});if(!r.ok)return new Response(null,{status:r.status===404?404:503});
 return Response.json(await r.json(),{headers:{'Cache-Control':'no-store'}});}catch{return new Response(null,{status:503});}
}
