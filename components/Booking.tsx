'use client';
import {useRef,useState} from 'react';
import {Form,types,initialForm,event,contact,interval,day} from '@/lib/booking';
import {Challenge} from './Challenge';
import {BookingSchedule} from './BookingSchedule';
import {brand} from '@/content/site';
import './booking-public.css';
export function Fields({v,set,mode,errors={},minimumDate,hideSchedule=false}:{v:Form;set:(v:Form)=>void;mode:'event'|'contact'|'all';errors?:Record<string,string>;minimumDate?:string;hideSchedule?:boolean}){
 const field=(k:keyof Form,label:string,props:React.InputHTMLAttributes<HTMLInputElement>={})=><label key={k}>{label}<input {...props} value={String(v[k]??'')} aria-invalid={!!errors[k]} onChange={e=>set({...v,[k]:k==='guests'?(e.target.value?Number(e.target.value):undefined):e.target.value})}/>{errors[k]&&<small className="error">{errors[k]}</small>}</label>;
 return <div className="formgrid">{mode!=='contact'&&<><label>Type d’événement<select value={v.eventType} onChange={e=>set({...v,eventType:e.target.value as Form['eventType']})}>{Object.entries(types).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>{v.eventType==='other'&&field('eventTypeOther','Précisez le type',{maxLength:100,required:true})}{!hideSchedule&&<>{field('date','Date',{type:'date',required:true,min:minimumDate})}{field('start','Heure de début',{type:'time',required:true})}{field('end','Heure de fin',{type:'time',required:true})}<label className="check full"><input type="checkbox" checked={v.nextDay} onChange={e=>set({...v,nextDay:e.target.checked})}/> La fin est le lendemain</label></>}{field('city','Ville / gouvernorat',{required:true,maxLength:100})}{field('venue','Lieu ou adresse (facultatif)',{maxLength:250,placeholder:'À préciser'})}{field('guests','Nombre d’invités (facultatif)',{type:'number',min:1,max:100000})}<label className="full">Informations complémentaires (facultatif)<textarea rows={3} maxLength={1000} value={v.customerNotes??''} onChange={e=>set({...v,customerNotes:e.target.value})}/></label>{!hideSchedule&&<p className="hint full">Horaires indiqués à l’heure de Tunis.</p>}</>}
 {mode!=='event'&&<>{field('name','Nom complet',{required:true,maxLength:100,autoComplete:'name'})}{field('phone','Téléphone',{required:true,type:'tel',autoComplete:'tel',placeholder:'+216 …'})}{field('email','E-mail (facultatif)',{type:'email',autoComplete:'email',maxLength:254})}</>}</div>;
}
export function BookingForm({markDirty,enabled=true}:{markDirty?:(v:boolean)=>void;enabled?:boolean}){
 const [v,S]=useState<Form>(initialForm),[step,setStep]=useState(0),[errors,E]=useState<Record<string,string>>({}),[note,N]=useState(''),[ref,R]=useState(''),[ack,A]=useState(false),[pending,P]=useState(false),[cycle,C]=useState(0),[token,T]=useState(''),[copied,Copy]=useState(false);
 const id=useRef(''),lock=useRef(false),heading=useRef<HTMLHeadingElement>(null);
 const edit=(next:Form)=>{S(next);id.current='';markDirty?.(true);};
 const go=(i:number)=>{setStep(i);requestAnimationFrame(()=>heading.current?.focus());};
 const reviewStep = 3;
 const schedule = interval(v);
 const formattedDate = v.date ? day(v.date).setLocale('fr').toFormat('d LLLL yyyy') : '';
 async function submit(e:React.FormEvent){e.preventDefault();E({});N('');
 if(step===0){
   if(!v.date||!schedule||schedule.startAt<=Date.now()){N('Choisissez une date future et des horaires valides.');return;}
   go(1);return;
 }
 if(step<reviewStep){
   const result=(step===1?event:contact).safeParse(v);
   if(!result.success){E(Object.fromEntries(result.error.issues.map(x=>[String(x.path[0]),x.message])));N('Vérifiez les champs indiqués.');return;}
   go(step+1);return;
 }
 if(lock.current||!ack||!enabled)return;lock.current=true;P(true);if(!id.current)id.current=crypto.randomUUID();
 try{const response=await fetch('/api/bookings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...v,idempotencyKey:id.current,privacyNoticeVersion:'v1',acknowledged:true,turnstileToken:token})});const j=await response.json();
 if(!response.ok||!j.ok){E(j.error?.fields??{});N(j.error?.message??'Impossible d’envoyer la demande.');if(j.error?.code==='overlap'){E({start:'Choisissez un autre créneau.'});go(0);}return;}R(j.data.reference);markDirty?.(false);
 }catch{N('Connexion interrompue. Réessayez : votre demande ne sera pas dupliquée.');}
 finally{lock.current=false;P(false);T('');C(x=>x+1);}
 }
 if(ref)return <div className="success booking-success" role="status"><p className="kicker">Demande reçue</p><h2>Merci, {v.name.split(' ')[0]}.</h2><p>Votre demande est en attente. Nous vous contacterons pour confirmer l’événement et le tarif.</p><p className="reference">{ref}</p><p>{types[v.eventType]} · {v.date} · {v.start}–{v.end}{v.nextDay?' (+1 jour)':''} · {v.city}</p><button className="btn alt brand-button" onClick={async()=>{try{await navigator.clipboard.writeText(ref);Copy(true);}catch{Copy(false);}}}>{copied?'Référence copiée':'Copier la référence'}</button> <a className="under" href="tel:+21644380201">Nous appeler</a></div>;
 return <form className="booking booking-public" onSubmit={submit}>
  <aside className="booking-aside">
   <img src={brand.logo} alt="La Sangria" width={150} height={66}/>
   <h2>Bar mobile à cocktails</h2>
   <p>Indiquez la date et les horaires de votre événement. Notre équipe vérifiera la disponibilité.</p>
   {formattedDate&&<p className="booking-selection"><strong>{formattedDate}</strong>{v.start&&v.end&&<><br/>{v.start}–{v.end}{v.nextDay?' (+1 jour)':''}</>}</p>}
  </aside>
  <div className="booking-main">
   <ol className="steps" aria-label="Progression">{['Date et heure','Événement','Coordonnées','Vérification'].map((label,i)=><li key={label} aria-current={step===i?'step':undefined}>{label}</li>)}</ol>
   <h2 ref={heading} tabIndex={-1}>{['Date et horaires','Votre événement','Vos coordonnées','Vérifiez votre demande'][step]}</h2>
   {!enabled&&<p className="notice">Le formulaire est momentanément indisponible. <a href="tel:+21644380201">Contactez-nous par téléphone.</a></p>}
   {step===0?<BookingSchedule value={v} onChange={edit} error={errors.start}/>:step<reviewStep?<Fields v={v} set={edit} mode={step===1?'event':'contact'} errors={errors} hideSchedule/>:<>
<div className="review"><div><b>{types[v.eventType]}{v.eventType==='other'?' : '+v.eventTypeOther:''}</b><p>{v.date} · {v.start}–{v.end}{v.nextDay?' (+1 jour)':''}<br/>{v.city}{v.venue?' · '+v.venue:''}{v.guests?' · '+v.guests+' invités':''}</p>{v.customerNotes&&<p>{v.customerNotes}</p>}<button type="button" onClick={()=>go(1)}>Modifier l’événement</button></div><div><b>{v.name}</b><p>{v.phone}{v.email&&<><br/>{v.email}</>}</p><button type="button" onClick={()=>go(2)}>Modifier les coordonnées</button></div></div>
 <label className="check"><input type="checkbox" required checked={ack} onChange={e=>A(e.target.checked)}/><span>J’ai lu la <a href="/confidentialite" target="_blank" rel="noreferrer">notice de confidentialité</a> et j’accepte le traitement de ma demande.</span></label><button className="schedule-edit" type="button" onClick={()=>go(0)}>Modifier la date ou les horaires</button><p className="hint">Nous vous recontacterons pour confirmer la date et le tarif.</p>{enabled&&<Challenge action="booking" setToken={T} cycle={cycle}/>}</>}
 {note&&<p className="error" role="alert">{note}</p>}
 {step===reviewStep&&Object.entries(errors).map(([k,m])=><small className="error" key={k}>{m} </small>)}
 <div className="formactions">{step>0&&<button className="btn alt brand-button" type="button" disabled={pending} onClick={()=>go(step-1)}>Retour</button>}<button className="btn brand-button" disabled={pending||(step===reviewStep&&(!enabled||!ack||!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!token))}>{step<reviewStep?'Continuer':pending?'Envoi en cours…':'Confirmer ma demande'}</button></div></div></form>;
}
