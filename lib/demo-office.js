import 'server-only';
import {get,put,list,del} from '@vercel/blob';
import {createHmac} from 'node:crypto';
export const states=['Ricevuto','In lavorazione','Pronto','Spedito','Annullato'];
export const validCode=c=>/^(?:R-[A-F0-9]{12}|RAIA-[A-F0-9]{32})$/.test(c);
const opts={access:'private',addRandomSuffix:false,contentType:'application/json'};
async function read(path){
 const blob=await get(path,{access:'private',useCache:false});
 return blob?.stream ? new Response(blob.stream).json():null;
}
export async function readOrder(code){
 if(!validCode(code))return null;
 const record=await read('orders/'+code+'.json');
 if(record)record.status=(await read('states/'+code+'.json'))?.status||record.status;
 return record;
}
export async function deleteOrder(code){
 if(!validCode(code))throw Error('Codice ordine non valido');
 await del(['orders/'+code+'.json','states/'+code+'.json']);
}
export async function changeState(code,status){
 if(!states.includes(status)||!await readOrder(code))throw Error('Ordine non valido');
 await put('states/'+code+'.json',JSON.stringify({status}),{...opts,allowOverwrite:true});
}
export async function archive(record){
 try{await put('orders/'+record.code+'.json',JSON.stringify(record),opts);}
 catch(e){const previous=await readOrder(record.code);if(!previous||previous.hash!==record.hash)throw e;}
}
export async function overview(){
 const rows=[];let cursor;
 do{const page=await list({prefix:'orders/',cursor,limit:100});
 for(const blob of page.blobs){const code=blob.pathname.slice(7,-5);const order=await readOrder(code);
 if(order)rows.push({...order,lines:order.lines.map(({logoData,...line})=>({...line,hasLogo:!!logoData}))});}
 cursor=page.hasMore?page.cursor:null;}while(cursor);
 return rows.sort((a,b)=>b.date-a.date);
}
export async function office(action,payload){
 if(action==='save'){
 const code='R-'+createHmac('sha256',process.env.MAKITO_CLIENT_SECRET).update('order:'+payload.reference+payload.hash).digest('hex').slice(0,12).toUpperCase();
 await archive({...payload,code,date:Math.floor(Date.now()/1000),status:'Ricevuto'});
 return Response.json({reference:code});
 }
 const order=await readOrder(payload.code);
 if(!order)return new Response(null,{status:404});
 return Response.json({code:order.code,date:order.date,status:order.status,total:order.gross,items:order.lines.map(({name,type,quantity,finish,amount})=>({name,type,quantity,finish,amount}))});
}
