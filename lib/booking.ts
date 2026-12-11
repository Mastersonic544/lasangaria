import {DateTime} from 'luxon';
import {z} from 'zod';
export const zone='Africa/Tunis';
export const types={wedding:'Mariage',birthday:'Anniversaire',corporate:"Événement d’entreprise",private:'Fête privée',other:'Autre'} as const;
export const statuses={pending:'En attente',confirmed:'Confirmée',declined:'Refusée',cancelled:'Annulée',completed:'Terminée'} as const;
export const statusKeys=['pending','confirmed','declined','cancelled','completed'] as const;
export const nextStatuses:Record<keyof typeof statuses,readonly (keyof typeof statuses)[]> ={pending:['confirmed','declined','cancelled'],confirmed:['completed','cancelled','pending'],declined:['pending'],cancelled:['pending'],completed:[]};
const short=(n:number)=>z.string().trim().max(n,'Texte trop long');
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const datePattern=/^\d{4}-\d\d-\d\d$/;
const phone=short(40).transform(v=>v.replace(/[\s().-]/g,'').replace(/^00/,'+')).transform(v=>/^\d{8}$/.test(v)?'+216'+v:v).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/,'Numéro de téléphone invalide'));
export const event=z.object({eventType:z.enum(['wedding','birthday','corporate','private','other']),eventTypeOther:short(100).optional(),date:z.string().regex(datePattern,'Date requise'),start:z.string().regex(clock,'Heure de début requise'),end:z.string().regex(clock,'Heure de fin requise'),nextDay:z.boolean(),city:short(100).min(1,'Ville requise'),venue:short(250).optional(),guests:z.number().int().min(1).max(100000).optional(),customerNotes:short(1000).optional()});
export const contact=z.object({name:short(100).min(2,'Nom requis'),phone,email:z.union([z.literal(''),z.email().max(254)]).optional()});
export const form=event.extend(contact.shape);
export type Form=z.input<typeof form>;
export const bookingInput=form.extend({idempotencyKey:z.uuid(),privacyNoticeVersion:z.literal('v1'),acknowledged:z.literal(true),turnstileToken:short(2048).optional()}).strict();
export const manualInput=bookingInput.omit({turnstileToken:true}).extend({source:z.enum(['phone','instagram','other'])}).strict();
export const updateInput=z.object({expectedVersion:z.number().int().positive(),operationId:z.uuid(),details:form.strict().optional(),status:z.enum(statusKeys).optional(),archived:z.boolean().optional(),adminNotes:short(1000).optional(),overrideReason:short(500).optional()}).strict();
export const day=(key?:string)=>key?DateTime.fromISO(key,{zone}).startOf('day'):DateTime.now().setZone(zone).startOf('day');
export const local=(ms:number)=>DateTime.fromMillis(ms,{zone,locale:'fr-TN'});
export function interval(v:Pick<Form,'date'|'start'|'end'|'nextDay'>){
 const start=DateTime.fromISO(v.date+'T'+v.start,{zone}),end=DateTime.fromISO(v.date+'T'+v.end,{zone}).plus({days:v.nextDay?1:0});
 if(!start.isValid||!end.isValid||end.toMillis()<=start.toMillis()||end.toMillis()-start.toMillis()>86400000) return null;
 return {startAt:start.toMillis(),endAt:end.toMillis()};
}
export function overlaps(a:{startAt:number;endAt:number},b:{startAt:number;endAt:number}){return a.startAt<b.endAt&&b.startAt<a.endAt;}
export const initialForm:Form={eventType:'wedding',eventTypeOther:'',date:'',start:'',end:'',nextDay:false,city:'',venue:'',customerNotes:'',name:'',phone:'',email:''};
export type Booking={id:string;reference:string;name:string;phone:string;email?:string;eventType:Form['eventType'];eventTypeOther?:string;city:string;venue?:string;guests?:number;startAt:number;endAt:number;timezone:string;customerNotes?:string;adminNotes?:string;source:'website'|'phone'|'instagram'|'other';status:keyof typeof statuses;version:number;archived:boolean;privacyNoticeVersion:string;createdAt:number;updatedAt:number};
export type Audit={id?:string;bookingId?:string;action:string;actor:string;at:number;fromStatus?:string;toStatus?:string;version?:number;fields?:string[];override?:boolean};
