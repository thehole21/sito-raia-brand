import 'server-only';
import {getVercelOidcToken} from '@vercel/oidc';
export async function office(action,payload){
 return fetch('https://www.raiaweb.it:8443/'+action,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+await getVercelOidcToken(),'Content-Type':'application/json'},body:JSON.stringify(payload)});
}
