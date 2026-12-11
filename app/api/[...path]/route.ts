import {randomUUID} from 'node:crypto';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {bookingInput,manualInput,updateInput} from '@/lib/booking';
import {audit,bookings,create,detail,overview,patch} from '@/lib/repository';
import {body,challenge,changeAdminCode,guardOrigin,HttpError,limit,login,logout,needSession,unavailable,verifyAdminCode} from '@/lib/server';
import {adminReady,liveReady} from '@/lib/config';
export const runtime='nodejs';
export const dynamic='force-dynamic';
function validate<T>(schema:z.ZodType<T>,raw:unknown){
 const out=schema.safeParse(raw);if(out.success)return out.data;
 const fields:Record<string,string>={};for(const i of out.error.issues)if(i.path[0])fields[String(i.path[0])]=i.message;
 throw new HttpError(422,'validation','Vérifiez les champs du formulaire.',fields);
}
async function run(req:Request,{params}:{params:Promise<{path:string[]}>}){
 const requestId=randomUUID(),headers:Record<string,string>={'Cache-Control':'private, no-store','X-Request-ID':requestId};
 const ok=(data:unknown,status=200)=>NextResponse.json({ok:true,data},{status,headers});
 try{
 const {path}=await params,p=new URL(req.url).searchParams,m=req.method;
 if(m!=='GET')guardOrigin(req);
 if(path.join('/')==='bookings'&&m==='POST'){if(!liveReady())throw unavailable();const v=validate(bookingInput,await body(req));await limit(req,'booking');await challenge(v.turnstileToken,'booking');const x=await create(v,'website');return ok({reference:x.reference,state:'accepted'},x.created?201:200);}
 if(path[0]!=='admin')throw new HttpError(404,'not_found','Route introuvable.');
 if(path.length===2&&path[1]==='login'&&m==='POST'){if(!adminReady())throw unavailable();await limit(req,'login');const v=validate(z.object({code:z.string().min(1).max(256),token:z.string().max(2048).optional()}).strict(),await body(req));await challenge(v.token,'login');const version=await verifyAdminCode(v.code);if(!version)throw new HttpError(401,'auth','Connexion impossible.');return ok(await login(version));}
 const s=await needSession();
 if(path.length===2){
 switch(path[1]){
 case 'access-code':if(m==='POST'){await limit(req,'access-code');const v=validate(z.object({currentCode:z.string().min(1).max(256),newCode:z.string().min(14).max(256),confirmation:z.string().min(14).max(256)}).strict(),await body(req));if(v.newCode!==v.confirmation)throw new HttpError(422,'confirmation','Les nouveaux codes ne correspondent pas.');return ok(await changeAdminCode(s,v.currentCode,v.newCode));}break;
 case 'session':if(m==='GET')return ok({authenticated:true,expiresAt:s.expiresAt});break;
 case 'logout':if(m==='POST'){await logout();return ok({authenticated:false});}break;
 case 'bookings':if(m==='GET')return ok(await bookings(p));if(m==='POST'){if(!liveReady())throw new HttpError(503,'booking_disabled','La création de réservations est désactivée jusqu’à la validation de la notice de confidentialité.');const v=validate(manualInput,await body(req));const result=await create(v,v.source);return ok({reference:result.reference},result.created?201:200);}break;
 case 'overview':if(m==='GET')return ok(await overview(p));break;
 case 'audit':if(m==='GET')return ok(await audit(p));break;
 }
 }
 if(path.length===3&&path[1]==='bookings'){
 const id=validate(z.uuid(),path[2]);if(m==='GET')return ok(await detail(id));if(m==='PATCH')return ok(await patch(id,validate(updateInput,await body(req))));
 }
 throw new HttpError(404,'not_found','Route introuvable.');
 }catch(error){const e=error instanceof HttpError?error:unavailable();if(e.retry)headers['Retry-After']=String(e.retry);return NextResponse.json({ok:false,error:{code:e.code,message:e.message,...(e.fields?{fields:e.fields}:{})}},{status:e.status,headers});}
}
export {run as GET,run as POST,run as PATCH};
