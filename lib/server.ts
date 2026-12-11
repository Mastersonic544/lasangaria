import 'server-only';
import {cert,getApp,getApps,initializeApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {createHash,createHmac,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {cookies} from 'next/headers';
import {emulator,adminReady} from './config';
import {allowsOrigin} from './site';
const kdf=promisify(scrypt);
export const cookie=()=>emulator()?'ls_session':'__Host-ls_session';
export const lifetime=8*3600;
export class HttpError extends Error{
 constructor(public status:number,public code:string,message:string,public fields?:Record<string,string>,public retry?:number){super(message);}
}
export const unavailable=()=>new HttpError(503,'unavailable','Service momentanément indisponible. Veuillez réessayer.');
export function db(){if(!adminReady())throw unavailable();
 const p=process.env;const app=getApps().length?getApp():initializeApp({projectId:p.FIREBASE_PROJECT_ID,databaseURL:p.FIREBASE_DATABASE_URL,...(emulator()?{}:{credential:cert({projectId:p.FIREBASE_PROJECT_ID!,clientEmail:p.FIREBASE_CLIENT_EMAIL!,privateKey:p.FIREBASE_PRIVATE_KEY!.replace(/\\n/g,'\n')})})});
 return getDatabase(app);
}
export function keyed(scope:'SESSION'|'BOOKING'|'RATE_LIMIT',value:string){
 const key=process.env[scope+'_HMAC_KEY'];if(!key||key.length<32)throw unavailable();
 return createHmac('sha256',key).update(value).digest('hex');
}
export function guardOrigin(req:Request){
 const origin=req.headers.get('origin');
 if(!origin||!allowsOrigin(origin)||req.headers.get('sec-fetch-site')==='cross-site')throw new HttpError(403,'origin','Requête non autorisée.');
 return origin;
}
export async function body(req:Request){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')??''))throw new HttpError(400,'json','Format JSON requis.');
 const reader=req.body?.getReader();if(!reader)throw new HttpError(400,'json','Corps requis.');
 let size=0;const chunks:Uint8Array[]=[];
 try{for(;;){const item=await reader.read();if(item.done)break;size+=item.value.length;if(size>16384){await reader.cancel();throw new HttpError(400,'size','Données trop volumineuses.');}chunks.push(item.value);}}
 finally{reader.releaseLock();}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;}catch{throw new HttpError(400,'json','JSON invalide.');}
}
export async function limit(req:Request,kind:'login'|'booking'|'access-code'){
 const now=Date.now(),sensitive=kind!=='booking',span=sensitive?600000:300000;
 // Only the platform-provided Vercel header is trusted. Other hosts share the conservative fallback bucket.
 const address=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim().slice(0,80):undefined;
 const counters=[{identity:address??'shared',max:sensitive?8:18},{identity:'global',max:sensitive?60:160}];
 for(const {identity,max} of counters){const ref=db().ref('rateLimits/'+keyed('RATE_LIMIT',kind+':'+identity));
 const x=await ref.transaction(v=>!v||v.expiresAt<=now?{count:1,expiresAt:now+span}:v.count>=max?undefined:{...v,count:v.count+1},undefined,false);
 if(!x.committed)throw new HttpError(429,'rate','Trop de tentatives. Réessayez dans quelques minutes.',undefined,Math.ceil(span/1000));}
}
export async function challenge(token:string|undefined,action:string,origin:string){
 if(emulator())return;
 if(!token||!process.env.TURNSTILE_SECRET_KEY)throw new HttpError(422,'challenge','Veuillez terminer la vérification.');
 let result;try{const res=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET_KEY,response:token}),signal:AbortSignal.timeout(6000),cache:'no-store'});if(!res.ok)throw Error();result=await res.json();}catch{throw unavailable();}
 if(!result.success||result.hostname!==new URL(origin).hostname||result.action!==action)throw new HttpError(422,'challenge','Vérification expirée. Veuillez réessayer.');
}
type Credential={generation:string;version:string;hash:string};
type AdminSession={digest:string;expiresAt:number;version:string};
function resolveCredential(row:Credential|null):Credential {
 const generation=process.env.ADMIN_CREDENTIAL_VERSION;
 const hash=process.env.ADMIN_CODE_HASH;
 if(!generation||!hash)throw unavailable();
 if(row?.generation!==generation)return {generation,version:generation,hash};
 if(!/^[a-f0-9]{64}$/.test(row.version)||!row.hash)throw unavailable();
 return row;
}
const credentialRef=()=>{
 const generation=process.env.ADMIN_CREDENTIAL_VERSION;
 if(!generation)throw unavailable();
 return db().ref('adminCredentials/'+createHash('sha256').update(generation).digest('hex'));
};
async function readCredential(){return resolveCredential((await credentialRef().get()).val());}
async function matchesCode(code:string,hash:string){
 if(code.length<1||code.length>256||(!emulator()&&code.length<14))return false;
 const [salt,hex,...extra]=hash.split(':');
 if(extra.length||!/^[a-f0-9]{32,128}$/i.test(salt??'')||!/^[a-f0-9]{128}$/i.test(hex??''))throw unavailable();
 const actual=await kdf(code,Buffer.from(salt,'hex'),64) as Buffer;
 return timingSafeEqual(actual,Buffer.from(hex,'hex'));
}
export async function verifyAdminCode(code:string){
 const credential=await readCredential();
 if(!await matchesCode(code,credential.hash))return null;
 if(credential.version!==credential.generation)return credential.version;
 // Only a correct bootstrap code can initialize this generation. If a
 // concurrent sign-in or rotation wins the transaction, read the winner.
 const initial={...credential,version:randomBytes(32).toString('hex')};
 const result=await credentialRef().transaction(row=>row?.generation===credential.generation?undefined:initial,undefined,false);
 const current=result.committed?resolveCredential(result.snapshot.val()):await readCredential();
 return current.generation===credential.generation&&current.hash===credential.hash&&current.version!==current.generation?current.version:null;
}
export async function session():Promise<AdminSession|null>{
 const token=(await cookies()).get(cookie())?.value;
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const digest=keyed('SESSION',token),v=(await db().ref('authSessions/'+digest).get()).val();
 if(!v||typeof v.expiresAt!=='number'||v.expiresAt<=Date.now())return null;
 const {version}=await readCredential();
 return v.credentialVersion===version?{digest,expiresAt:v.expiresAt,version}:null;
}
export async function needSession(){const s=await session();if(!s)throw new HttpError(401,'auth','Connexion requise.');return s;}
export async function login(credentialVersion:string,oldDigest?:string){
 const token=randomBytes(32).toString('hex'),expiresAt=Date.now()+lifetime*1000;
 const rows:Record<string,unknown>={[keyed('SESSION',token)]:{expiresAt,credentialVersion}};
 if(oldDigest)rows[oldDigest]=null;await db().ref('authSessions').update(rows);
 (await cookies()).set(cookie(),token,{httpOnly:true,secure:!emulator(),sameSite:'lax',path:'/',maxAge:lifetime});return {expiresAt};
}
export async function changeAdminCode(s:AdminSession,currentCode:string,newCode:string){
 const current=await readCredential();
 if(s.version!==current.version)throw new HttpError(401,'auth','Reconnectez-vous pour continuer.');
 if(!await matchesCode(currentCode,current.hash))throw new HttpError(422,'current_code','Le code actuel est incorrect.');
 if(newCode===currentCode||newCode.trim().length<14)throw new HttpError(422,'new_code','Choisissez un nouveau code différent d’au moins 14 caractères.');
 const salt=randomBytes(32),digest=await kdf(newCode,salt,64) as Buffer;
 const next={generation:current.generation,version:randomBytes(32).toString('hex'),hash:salt.toString('hex')+':'+digest.toString('hex')};
 const result=await credentialRef().transaction(row=>{
  // On a cold transaction Firebase may first supply null. Compare against the server.
  if(!row&&current.version!==current.generation)return null;
  return resolveCredential(row).version===current.version?next:undefined;
 },undefined,false);
 if(!result.committed||result.snapshot.child('version').val()!==next.version)throw new HttpError(409,'credential_changed','Le code a déjà été modifié. Reconnectez-vous.');
 // The version check revokes other sessions even if creating a replacement session fails.
 return await login(next.version,s.digest);
}
export async function logout(){const s=await session();if(s)await db().ref('authSessions/'+s.digest).remove();(await cookies()).set(cookie(),'',{httpOnly:true,secure:!emulator(),sameSite:'lax',path:'/',maxAge:0});}
