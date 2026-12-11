import 'server-only';
import {randomBytes,randomUUID} from 'node:crypto';
import {db,HttpError,keyed,unavailable} from './server';
import {Booking,Form,Audit,day,local,interval,zone,overlaps,nextStatuses,statusKeys,updateInput} from './booking';
import type {z} from 'zod';
type RecordBooking=Omit<Booking,'id'>&{requestHash:string};
type Operation={id:string;hash:string;version:number};
type Store={bookings?:Record<string,RecordBooking>;audit?:Record<string,Audit>;mutations?:Record<string,Operation>;settings?:{setupMinutes?:number;tearDownMinutes?:number}};
type Create=Form&{idempotencyKey:string;privacyNoticeVersion:string};
const missing=()=>new HttpError(404,'not_found','Réservation introuvable.');
function dto(id:string,row:RecordBooking):Booking{const {requestHash,...safe}=row;void requestHash;return {id,...safe};}
function values(v:Form, future:boolean){
 const window=interval(v);if(!window||future&&window.startAt<=Date.now())throw new HttpError(422,'validation','Vérifiez les horaires.',{date:'Choisissez une date valide et une fin après le début.'});
 if(v.eventType==='other'&&!v.eventTypeOther)throw new HttpError(422,'validation','Précisez le type.',{eventTypeOther:'Type requis.'});
 return {eventType:v.eventType,...(v.eventType==='other'&&v.eventTypeOther?{eventTypeOther:v.eventTypeOther}:{}),city:v.city,...(v.venue?{venue:v.venue}:{}),...(v.guests?{guests:v.guests}:{}),...(v.customerNotes?{customerNotes:v.customerNotes}:{}),name:v.name,phone:v.phone,...(v.email?{email:v.email}:{}),...window,timezone:zone};
}
const occupies=(b:Pick<RecordBooking,'status'|'archived'>)=>b.status==='confirmed'||(b.status==='pending'&&!b.archived);
function slotTaken(s:Store,window:{startAt:number;endAt:number},id:string){
 const before=(s.settings?.setupMinutes??0)*60000,after=(s.settings?.tearDownMinutes??0)*60000;
 const buffered=(b:{startAt:number;endAt:number})=>({startAt:b.startAt-before,endAt:b.endAt+after});
 const requested=buffered(window);
 return Object.entries(s.bookings??{}).some(([key,b])=>key!==id&&occupies(b)&&overlaps(requested,buffered(b)));
}
export async function create(input:Create,source:Booking['source']){
 const now=Date.now(),id=input.idempotencyKey,normalized=values(input,false),privacyNoticeVersion=input.privacyNoticeVersion;
 const requestHash=keyed('BOOKING',JSON.stringify({source,privacyNoticeVersion,...normalized}));
 const ref=db().ref('operations'),eid=randomUUID();
 for(let attempt=0;attempt<3;attempt++){
 const reference='LS-'+randomBytes(6).toString('hex').toUpperCase();
 let conflict=false;
 const result=await ref.transaction((s:Store|null)=>{
 conflict=false;
 const x=s??{};if(x.bookings?.[id]||Object.values(x.bookings??{}).some(b=>b.reference===reference)||(source==='website'&&normalized.startAt<=now))return;
 if(slotTaken(x,normalized,id)){conflict=true;return;}
 const row:RecordBooking={...normalized,reference,requestHash,source,status:'pending',version:1,archived:false,privacyNoticeVersion,createdAt:now,updatedAt:now};
 return {...x,bookings:{...x.bookings,[id]:row},audit:{...x.audit,[eid]:{bookingId:id,action:source==='website'?'created':'manual_created',actor:source==='website'?'visitor':'owner',at:now,toStatus:'pending',version:1}}};
 },undefined,false);
 if(result.committed)return {created:true,reference};
 const existing=(await ref.child('bookings/'+id).get()).val() as RecordBooking|null;
 if(existing){if(existing.requestHash!==requestHash)throw new HttpError(409,'duplicate','Cette demande correspond à une autre version.');return {created:false,reference:existing.reference};}
 if(conflict)throw new HttpError(409,'overlap','Ce créneau vient d’être pris. Choisissez un autre horaire. Vos autres informations sont conservées.');
 if(source==='website'&&normalized.startAt<=now)throw new HttpError(422,'past','Choisissez une date et une heure futures.',{date:'L’événement doit être dans le futur.'});
 }
 throw unavailable();
}
export async function detail(id:string){
 const [s,a]=await Promise.all([db().ref('operations/bookings/'+id).get(),db().ref('operations/audit').orderByChild('bookingId').equalTo(id).limitToLast(60).get()]);
 if(!s.exists())throw missing();
 return {booking:dto(id,s.val()),history:Object.entries(a.val()??{}).map(([id,x])=>({id,...x as Audit})).sort((x,y)=>y.at-x.at)};
}
export async function patch(id:string,input:z.infer<typeof updateInput>){
 const now=Date.now(),ref=db().ref('operations'),hash=keyed('BOOKING',JSON.stringify({id,...input})),d=input.details?values(input.details,false):null;
 let problem:HttpError|null=null;
 const result=await ref.transaction((s:Store|null)=>{
 problem=null;const current=s?.bookings?.[id],previous=s?.mutations?.[input.operationId];
 const reject=(status:number,code:string,message:string)=>{problem=new HttpError(status,code,message);return undefined;};
 // A cold RTDB transaction can initially see null; returning it compares against the server.
 if(!s)return null;
 if(!current){problem=missing();return;}
 if(previous){if(previous.hash!==hash||previous.id!==id)return reject(409,'operation','Cette opération correspond à une autre modification.');return;}
 if(current.version!==input.expectedVersion)return reject(409,'stale','Réservation modifiée. Rechargez sa version actuelle.');
 const target=input.status??current.status;
 if(target!==current.status&&!nextStatuses[current.status].includes(target))return reject(422,'transition','Changement de statut non autorisé.');
 if((target==='pending'&&target!==current.status||current.status==='completed'&&(d||input.adminNotes!==undefined))&&!input.overrideReason)return reject(422,'reason','Indiquez un motif.');
 let b:RecordBooking={...current};
 if(d){delete b.eventTypeOther;delete b.venue;delete b.guests;delete b.customerNotes;delete b.email;b={...b,...d};}
 if(input.adminNotes!==undefined)b.adminNotes=input.adminNotes;
 b.archived=input.archived??b.archived;b.status=target;
 const changed=Object.keys(b).filter(k=>b[k as keyof RecordBooking]!==current[k as keyof RecordBooking]);
 const stateChange=changed.some(k=>['startAt','endAt','status','archived'].includes(k));
 if(stateChange&&occupies(b)&&slotTaken(s,b,id))return reject(409,'overlap','Ce créneau est déjà occupé. Choisissez un autre horaire.');
 b.version++;b.updatedAt=now;
 const action=b.archived!==current.archived?(b.archived?'archived':'unarchived'):target!==current.status?target:'edited';
 return {...s,bookings:{...s.bookings,[id]:b},mutations:{...s.mutations,[input.operationId]:{id,hash,version:b.version}},audit:{...s.audit,[input.operationId]:{bookingId:id,action,actor:'owner',at:now,fromStatus:current.status,toStatus:target,version:b.version,fields:changed,...(input.overrideReason?{override:true}:{})}}};
 },undefined,false);
 if(result.committed){const final=result.snapshot.child('bookings/'+id);if(!final.exists())throw missing();return dto(id,final.val());}
 if(problem)throw problem;
 const op=(await ref.child('mutations/'+input.operationId).get()).val() as Operation|null;
 if(!op||op.hash!==hash||op.id!==id)throw new HttpError(409,'stale','Rechargez la réservation.');
 return (await detail(id)).booking;
}
function bounds(p:URLSearchParams,maxDays=93){
 const parse=(v:string|null)=>v&&(/^\d{4}-\d\d-\d\d$/.test(v))?day(v):null;
 const from=parse(p.get('from'))??(!p.has('from')?day().minus({days:30}):null),to=parse(p.get('to'))??(!p.has('to')?day().plus({days:60}):null);
 if(!from?.isValid||!to?.isValid||to<=from||to.diff(from,'days').days>maxDays)throw new HttpError(422,'range','Période invalide.');
 return {from:from.toMillis(),to:to.toMillis()};
}
function page<T extends {id?:string}>(rows:T[],p:URLSearchParams,at:(r:T)=>number){
 const raw=p.get('limit')??'50';if(!/^\d{1,3}$/.test(raw)||Number(raw)<1||Number(raw)>100)throw new HttpError(422,'limit','Taille de page invalide.');
 const n=Number(raw),cursor=p.get('cursor');const by=(v:T)=>at(v)+':'+v.id;
 if(cursor&&!/^-?\d{1,16}:[a-f0-9-]{36}$/i.test(cursor))throw new HttpError(422,'cursor','Curseur invalide.');
 const filtered=cursor?rows.filter(x=>{const colon=cursor.indexOf(':'),time=Number(cursor.slice(0,colon));return at(x)>time||at(x)===time&&x.id!>cursor.slice(colon+1);}):rows;
 const selected=filtered.slice(0,n);
 return {rows:selected,nextCursor:filtered.length>n?by(selected[n-1]):null};
}
async function rows(p:URLSearchParams){
 const {from,to}=bounds(p), order=p.get('order')==='createdAt'?'createdAt':'startAt';
 const status=p.get('status');if(status&&!statusKeys.some(k=>k===status))throw new HttpError(422,'status','Statut invalide.');
 const snap=await db().ref('operations/bookings').orderByChild(order).startAt(order==='startAt'?from-86400000:from).endBefore(to).get();
 return Object.entries(snap.val()??{}).map(([k,v])=>dto(k,v as RecordBooking)).filter(v=>(p.get('archived')==='1'||!v.archived)&&(!status||v.status===status)&&(order==='createdAt'||v.endAt>from)).sort((a,b)=>a[order]-b[order]||a.id.localeCompare(b.id));
}
export async function bookings(p:URLSearchParams){return page(await rows(p),p,b=>p.get('order')==='createdAt'?b.createdAt:b.startAt);}
export async function audit(p:URLSearchParams){const {from,to}=bounds(p),s=await db().ref('operations/audit').orderByChild('at').startAt(from).endBefore(to).get();
 const action=p.get('action');const xs=Object.entries(s.val()??{}).map(([id,x])=>({id,...x as Audit})).filter(x=>!action||x.action===action).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));return page(xs,p,x=>x.at);}
export async function overview(p:URLSearchParams){
 const base=p.get('date')?day(p.get('date')!):day();if(!base.isValid)throw new HttpError(422,'date','Date invalide.');
 const month=base.startOf('month'),end=base.plus({days:7});
 const from=month<base?month:base,to=end>month.plus({months:1})?end:month.plus({months:1});
 const [bs,pending,log]=await Promise.all([rows(new URLSearchParams({from:from.toISODate()!,to:to.toISODate()!})),db().ref('operations/bookings').orderByChild('status').equalTo('pending').get(),audit(new URLSearchParams({from:base.minus({days:30}).toISODate()!,to:base.plus({days:1}).toISODate()!,limit:'100'}))]);
 const active=bs.filter(x=>!['cancelled','declined'].includes(x.status));
 const window=(a:number,b:number)=>active.filter(x=>overlaps(x,{startAt:a,endAt:b}));
 const today=window(base.toMillis(),base.plus({days:1}).toMillis()),week=window(base.toMillis(),end.toMillis());
 const confirmed=active.filter(x=>x.status==='confirmed'&&local(x.startAt).hasSame(month,'month')).length;
 const pendingRows=Object.entries(pending.val()??{}).map(([id,row])=>dto(id,row as RecordBooking)).filter(x=>!x.archived).sort((a,b)=>a.startAt-b.startAt||a.id.localeCompare(b.id));
 return {pending:pendingRows.slice(0,30),counts:{pending:pendingRows.length,today:today.length,week:week.length,confirmed},today:today.slice(0,30),upcoming:week.slice(0,30),recent:log.rows.slice(-8).reverse()};
}
