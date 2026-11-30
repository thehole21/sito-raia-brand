import {NextResponse} from 'next/server';
import {changeState,deleteOrder,readOrder,validCode} from '@/lib/demo-office';
import {session,passwordOK,login,logout} from '@/lib/demo-auth';
import {makitoDemoEnabled} from '@/lib/makito-demo';
const deny=()=>new Response(null,{status:403});
export async function POST(req){
 if(!makitoDemoEnabled()||req.headers.get('origin')!==new URL(req.url).origin)return deny();
 const f=await req.formData(),action=f.get('action');
 const back=(suffix='')=>NextResponse.redirect(new URL('/pannello'+suffix,req.url),303);
 if(action==='login'){
 const u=String(f.get('user')||'').trim().toLowerCase();
 if(!passwordOK(u,f.get('password')))return back('?errore=1');
 await login(u);return back();
 }
 if(!await session())return deny();
 if(action==='logout'){await logout();return back();}
 if(action==='delete'){
   const code=f.get('code');
   if(!validCode(code)||f.get('confirm')!=='yes')return deny();
   await deleteOrder(code);
   return back();
 }
 if(action==='status'){await changeState(f.get('code'),f.get('status'));return back();}
 return deny();
}
export async function GET(req){
 if(!makitoDemoEnabled()||!await session())return deny();
 const p=new URL(req.url).searchParams,code=p.get('code');
 if(!validCode(code))return deny();
 const line=(await readOrder(code))?.lines[Number(p.get('line'))];
 if(!line)return new Response(null,{status:404});
 if(p.get('asset')==='logo'&&line.logoData)return new Response(Buffer.from(line.logoData.split(',')[1],'base64'),{headers:{'Cache-Control':'no-store','Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="logo.'+line.logoData.split(';')[0].split('/')[1]+'"'}});
 return Response.json({variant:line.variant,caption:line.caption,design:line.design},{headers:{'Cache-Control':'no-store'}});
}
