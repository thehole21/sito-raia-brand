import 'server-only';
import {createHmac,timingSafeEqual,scryptSync} from 'node:crypto';
import {cookies} from 'next/headers';
import users from './demo-users.json';
const cookieName='__Host-raia-demo-office';
const equal=(a,b)=>a.length===b.length && timingSafeEqual(a,b);
export function passwordOK(user,password){
 const account=users[user];
 if(!Object.hasOwn(users,user)||typeof password!=='string'||password.length>160)return false;
 return equal(scryptSync(password,account.salt,32),Buffer.from(account.hash,'hex'));
}
function sign(text){return createHmac('sha256',process.env.MAKITO_CLIENT_SECRET).update('office-session-v1:'+text).digest('base64url');}
export async function session(){
 const value=(await cookies()).get(cookieName)?.value||'';
 const [user,expires,signature]=value.split('.');
 if(!Object.hasOwn(users,user)||!signature||Number(expires)<=Date.now())return null;
 return equal(Buffer.from(signature),Buffer.from(sign(user+'.'+expires)))?user:null;
}
export async function login(user){
 const data=user+'.'+(Date.now()+8*3600000);
 (await cookies()).set(cookieName,data+'.'+sign(data),{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:28800});
}
export async function logout(){(await cookies()).delete(cookieName);}

