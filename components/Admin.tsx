'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Challenge} from './Challenge';
import {Fields} from './Booking';
import {Audit,Booking,Form,day,initialForm,local,nextStatuses,overlaps,statuses,types} from '@/lib/booking';
import './admin.css';
const nav=[['/admin','Vue d’ensemble','▤'],['/admin/reservations','Réservations','≡'],['/admin/planning','Planning','◫'],['/admin/calendrier','Calendrier','▦'],['/admin/historique','Historique','◷'],['/admin/parametres','Paramètres','⚙']];
const actions:Record<string,string>={created:'Demande reçue',manual_created:'Ajout manuel',confirmed:'Confirmation',declined:'Refus',cancelled:'Annulation',completed:'Clôture',pending:'Réouverture',archived:'Archivage',unarchived:'Désarchivage',edited:'Modification',overlap_override:'Chevauchement accepté'};
class RequestError extends Error{constructor(public status:number,public code:string,message:string){super(message);}}
async function api<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const headers=method==='GET'?undefined:{'content-type':'application/json'};const r=await fetch('/api/admin/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 const j=await r.json();if(!r.ok||!j.ok)throw new RequestError(r.status,j.error?.code,j.error?.message??'Une erreur est survenue.');return j.data as T;
}
const dateText=(b:Booking)=>local(b.startAt).toFormat('dd LLL · HH:mm');
const hours=(b:Booking)=>local(b.startAt).toFormat('HH:mm')+' – '+local(b.endAt).toFormat('HH:mm')+(local(b.startAt).hasSame(local(b.endAt),'day')?'':' (+1 j)');
const active=(b:Booking)=>!b.archived&&!['declined','cancelled'].includes(b.status);
const formFrom=(b:Booking):Form=>({eventType:b.eventType,eventTypeOther:b.eventTypeOther??'',date:local(b.startAt).toISODate()!,start:local(b.startAt).toFormat('HH:mm'),end:local(b.endAt).toFormat('HH:mm'),nextDay:!local(b.startAt).hasSame(local(b.endAt),'day'),city:b.city,venue:b.venue??'',guests:b.guests,customerNotes:b.customerNotes??'',name:b.name,phone:b.phone,email:b.email??''});
export function Login(){const [code,S]=useState(''),[token,T]=useState(''),[cycle,C]=useState(0),[busy,B]=useState(false),[error,E]=useState('');
 return <main className="login-page"><div className="login-card"><img alt="La Sangria" src="/brand/logo.webp" width={155} height={69}/><p className="kicker">Espace gestion</p><h1>Connexion.</h1><p>Accédez au planning et aux demandes de réservation.</p><form onSubmit={async e=>{e.preventDefault();if(busy)return;B(true);E('');try{await api('login','POST',{code,token});location.assign('/admin');}catch(e){E(e instanceof RequestError&&e.status===429?'Trop de tentatives. Réessayez plus tard.':'Connexion impossible. Vérifiez votre code et réessayez.');}finally{B(false);T('');C(x=>x+1);}}}><label>Code d’accès<input type="password" autoComplete="current-password" value={code} onChange={e=>S(e.target.value)} maxLength={256} required/></label><Challenge action="login" setToken={T} cycle={cycle}/>{error&&<p className="error" role="alert">{error}</p>}<button className="btn" disabled={busy||!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!token}>{busy?'Connexion…':'Se connecter'} ↗</button></form></div></main>;
}
function AccessCodeSettings(){
 const [currentCode,Current]=useState(''),[newCode,New]=useState(''),[confirmation,Confirm]=useState('');
 const [pending,Pending]=useState(false),[error,Error]=useState(''),[done,Done]=useState(false);
 const busy=useRef(false);
 async function save(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy.current)return;Error('');Done(false);
  if(newCode!==confirmation){Error('Les nouveaux codes ne correspondent pas.');return;}
  busy.current=true;Pending(true);
  try{await api('access-code','POST',{currentCode,newCode,confirmation});Current('');New('');Confirm('');Done(true);}
  catch(e){if(e instanceof RequestError&&e.status===401){location.replace('/admin/login');return;}Error(e instanceof RequestError&&e.status!==503?e.message:'Impossible de confirmer la modification. Si vous avez été déconnecté, essayez le nouveau code.');}
  finally{busy.current=false;Pending(false);}
 }
 return <section className="admin-section access-code">
  <h2>Changer le code d’accès</h2><p>Cette modification déconnectera les autres appareils.</p>
  <form className="access-code-form" onSubmit={save} autoComplete="on">
   <label>Code actuel<input value={currentCode} onChange={e=>Current(e.target.value)} type="password" name="current-password" autoComplete="current-password" required maxLength={256}/></label>
   <label>Nouveau code<input value={newCode} onChange={e=>New(e.target.value)} type="password" name="new-password" autoComplete="new-password" aria-describedby="access-code-hint" required minLength={14} maxLength={256}/></label>
   <p id="access-code-hint" className="hint">Au moins 14 caractères. Une phrase facile à retenir fonctionne bien.</p>
   <label>Confirmer le nouveau code<input value={confirmation} onChange={e=>Confirm(e.target.value)} type="password" name="confirm-password" autoComplete="new-password" required minLength={14} maxLength={256}/></label>
   {error&&<p className="error" role="alert">{error}</p>}{done&&<p role="status">Code modifié. Les autres sessions ont été fermées.</p>}
   <button className="btn" type="submit" disabled={pending}>{pending?'Enregistrement…':'Changer le code'}</button>
  </form>
 </section>;
}
type Overview={counts:{pending:number;today:number;week:number;confirmed:number};today:Booking[];upcoming:Booking[];pending?:Booking[];recent:Audit[]};
type Page<T>={rows:T[];nextCursor:string|null};
function Badge({b}:{b:Booking}){return <span className={'badge '+b.status}>{b.archived?'Archivée':statuses[b.status]}</span>;}
type QuickStatus='confirmed'|'declined';
type RowActions={busy:boolean;change:(booking:Booking,status:QuickStatus)=>void};
function QuickActions({booking,actions}:{booking:Booking;actions:RowActions}){
 if(booking.status!=='pending'||booking.archived)return null;
 return <div className="booking-quick" aria-label={'Actions pour '+booking.name}>
  <a href={'tel:'+booking.phone}>Appeler</a>
  <button type="button" className="quick-accept" disabled={actions.busy} onClick={()=>actions.change(booking,'confirmed')}>Confirmer</button>
  <button type="button" className="quick-refuse" disabled={actions.busy} onClick={()=>actions.change(booking,'declined')}>Refuser</button>
 </div>;
}
function Rows({rows,open,quick}:{rows:Booking[];open:(id:string)=>void;quick:RowActions}){
 return rows.length?<div className="bookrows">{rows.map(b=><div className="booking-card" key={b.id}>
  <button className="bookrow" type="button" onClick={()=>open(b.id)}><span><strong>{b.name}</strong><small>{b.reference} · {types[b.eventType]}</small></span><span>{dateText(b)}<small>{b.city} · {b.phone}</small></span><Badge b={b}/></button>
  <QuickActions booking={b} actions={quick}/>
 </div>)}</div>:<p className="empty">Aucune réservation pour cette période.</p>;
}
function History({rows}:{rows:Audit[]}){return rows.length?<ol className="history">{rows.map((a,i)=><li key={a.id??i}><time>{local(a.at).toFormat('dd LLL yyyy · HH:mm')}</time><strong>{actions[a.action]??a.action}</strong><span>{a.actor==='visitor'?'Site public':'Gestion'}{a.fields?.length?' · '+a.fields.length+' champ(s) modifié(s)':''}{a.override?' · Avec motif':''}</span></li>)}</ol>:<p className="empty">Aucun changement pour cette période.</p>;}
export function Admin({view}:{view:string}){
 const [selected,D]=useState(day().toISODate()!),[start,Start]=useState(day().minus({days:14}).toISODate()!),[end,End]=useState(day().plus({days:60}).toISODate()!),[status,Status]=useState(''),[filter,F]=useState(''),[archive,Archive]=useState(false),[sort,Sort]=useState('startAt'),[week,W]=useState(false),[agenda,Agenda]=useState(false),[activity,Activity]=useState('');
 const [summary,Summary]=useState<Overview|null>(null),[rows,SetRows]=useState<Booking[]>([]),[events,Events]=useState<Audit[]>([]),[cursor,Cursor]=useState<string|null>(null),[updated,U]=useState(''),[note,N]=useState(''),[initial,Init]=useState(true),[tick,Tick]=useState(0);
 const [detail,Detail]=useState<{booking:Booking;history:Audit[]}|null>(null),[form,S]=useState<Form>(initialForm),[modal,Modal]=useState<''|'detail'|'new'>(''),[adminNotes,Notes]=useState(''),[change,Change]=useState(''),[reason,Reason]=useState(''),[manualSource,Source]=useState('phone'),[consent,Consent]=useState(false),[saving,Save]=useState(false),[dError,DE]=useState('');
 const editId=useRef(''),m=useRef<HTMLDialogElement>(null),track=useRef<HTMLDivElement>(null),lastMutation=useRef({key:'',payload:''}),viewDirty=useRef(false),panelOrigin=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(view==='reservations'&&new URLSearchParams(location.search).get('status')==='pending')Status('pending');},[view]);
 const [clock,Clock]=useState(()=>Date.now());const current=day(selected),today=local(clock).startOf('day');
 const displayDate=current.toFormat('dd LLLL yyyy',{locale:'fr-TN'});
 const calendar=useMemo(()=>{const d=day(selected);const first=week?d.startOf('week'):d.startOf('month').startOf('week');return {first,days:Array.from({length:week?7:42},(_,i)=>first.plus({days:i})),until:first.plus({days:week?7:42})};},[selected,week]);
 const query=useMemo(()=>{const p=new URLSearchParams({limit:'100'});
 if(view==='planning'){p.set('from',selected);p.set('to',day(selected).plus({days:1}).toISODate()!);}
 else if(view==='calendrier'){p.set('from',calendar.first.toISODate()!);p.set('to',calendar.until.toISODate()!);}
 else{p.set('from',start);p.set('to',end);}
 if(view==='reservations'){if(status)p.set('status',status);if(archive)p.set('archived','1');p.set('order',sort);}
 if(view==='historique'&&activity)p.set('action',activity);
 return p.toString();},[view,selected,calendar,start,end,status,archive,sort,activity]);
 const fetchPage=useCallback(async(cursor?:string,allPages=false)=>{
 if(view==='parametres'){await api('session');return;}
 const uri=query+(cursor?'&cursor='+encodeURIComponent(cursor):'');
 if(view==='overview'){Summary(await api<Overview>('overview'));return;}if(view==='historique'){const a=await api<Page<Audit>>('audit?'+uri);Events(prev=>cursor?[...prev,...a.rows]:a.rows);Cursor(a.nextCursor);return;}
 const a=await api<Page<Booking>>('bookings?'+uri);if(allPages&&a.nextCursor){let next:string|null=a.nextCursor;for(let i=0;next&&i<9;i++){const part:Page<Booking>=await api('bookings?'+query+'&cursor='+encodeURIComponent(next));a.rows.push(...part.rows);next=part.nextCursor;}a.nextCursor=next;}
 SetRows(prev=>cursor?[...prev,...a.rows]:a.rows);Cursor(a.nextCursor);
 },[query,view]);
 const expire=(e:unknown)=>{if(e instanceof RequestError&&e.status===401){SetRows([]);Events([]);Summary(null);Detail(null);location.replace('/admin/login');return true;}return false;};
 useEffect(()=>{let alive=true,timer:ReturnType<typeof setTimeout>|undefined,busy=false,slow=12000;
 const check=async()=>{if(!alive||busy)return;if(timer)clearTimeout(timer);if(document.hidden||!navigator.onLine){timer=setTimeout(check,12000);return;}busy=true;try{await fetchPage(undefined,view==='calendrier'||view==='planning');if(alive){Clock(Date.now());U(local(Date.now()).toFormat('HH:mm:ss'));N('');Init(false);}slow=12000;}catch(e){if(alive&&!expire(e)){N(e instanceof Error?e.message:'Mise à jour impossible.');Init(false);}slow=Math.min(slow*2,96000);}finally{busy=false;if(alive)timer=setTimeout(check,slow);}};
 void check();document.addEventListener('visibilitychange',check);window.addEventListener('online',check);return()=>{alive=false;clearTimeout(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('online',check);};
 },[fetchPage,tick,view]);
 useEffect(()=>{if(modal&&!m.current?.open)m.current?.showModal();if(!modal&&m.current?.open)m.current.close();},[modal]);
 useEffect(()=>{if(view==='planning'&&track.current)track.current.scrollLeft=8*44;},[view,selected]);
 const [quickBusy,QB]=useState(false),[feedback,Feedback]=useState(''),[quickError,QE]=useState('');
 const quickLock=useRef(false),quickOperation=useRef({payload:'',key:''});
 async function changePending(booking:Booking,status:QuickStatus){
  if(quickLock.current||saving)return;
  if(viewDirty.current&&m.current?.open){DE('Enregistrez ou annulez les modifications avant de changer le statut.');return;}
  const accepted=status==='confirmed';
  if(!window.confirm(accepted?'Confirmer cette réservation après votre appel ?':'Refuser cette demande et libérer le créneau ?'))return;
  const data={expectedVersion:booking.version,status};
  const payload=JSON.stringify([booking.id,data]);
  if(quickOperation.current.payload!==payload)quickOperation.current={payload,key:crypto.randomUUID()};
  quickLock.current=true;QB(true);QE('');DE('');Feedback('');
  try{
   await api('bookings/'+booking.id,'PATCH',{...data,operationId:quickOperation.current.key});
   if(m.current?.open){viewDirty.current=false;Modal('');}
   Feedback(accepted?'Réservation confirmée. Le créneau reste bloqué.':'Demande refusée. Le créneau a été libéré.');
   Tick(x=>x+1);
   try{await fetchPage(undefined,view==='calendrier'||view==='planning');}catch{}
  }catch(e){
   if(!expire(e)){
    const message=e instanceof Error?e.message:'Impossible de changer le statut.';
    if(m.current?.open)DE(message);else QE(message);
    if(e instanceof RequestError&&e.status===409)Tick(x=>x+1);
   }
  }finally{quickLock.current=false;QB(false);}
 }
 const quick:RowActions={busy:quickBusy||saving,change:changePending};
 const captureOrigin=()=>{panelOrigin.current=document.activeElement instanceof HTMLElement?document.activeElement:null;viewDirty.current=false;};
 async function open(id:string){try{const t=await api<{booking:Booking;history:Audit[]}>('bookings/'+id);captureOrigin();Detail(t);S(formFrom(t.booking));Notes(t.booking.adminNotes??'');Change('');Reason('');DE('');Modal('detail');}catch(e){if(!expire(e))N(e instanceof Error?e.message:'Impossible de charger.');}}
 function add(){captureOrigin();editId.current=crypto.randomUUID();S(initialForm);Consent(false);Source('phone');DE('');Modal('new');}
 const close=()=>{if(!saving&&(!viewDirty.current||window.confirm('Fermer sans enregistrer ?')))Modal('');};
 async function save(e:React.FormEvent,archive?:boolean){e.preventDefault();if(saving||quickLock.current)return;Save(true);DE('');
 try{if(modal==='new'){await api('bookings','POST',{...form,source:manualSource,idempotencyKey:editId.current,acknowledged:consent,privacyNoticeVersion:'v1'});}
 else if(detail){if((archive!==undefined||['cancelled','declined','pending'].includes(change))&&!window.confirm('Confirmer cette action ?'))return;
 const data={expectedVersion:detail.booking.version,details:form,adminNotes, ...(change?{status:change}:{}),...(reason?{overrideReason:reason}:{}),...(archive!==undefined?{archived:archive}:{})};
 const payload=JSON.stringify(data);if(lastMutation.current.payload!==payload)lastMutation.current={payload,key:crypto.randomUUID()};
 await api('bookings/'+detail.booking.id,'PATCH',{...data,operationId:lastMutation.current.key});
 }viewDirty.current=false;Modal('');Tick(x=>x+1);
 }catch(e){if(!expire(e))DE(e instanceof Error?e.message:'Enregistrement impossible.');}finally{Save(false);}}
 const term=filter.toLocaleLowerCase().trim(),listed=rows.filter(b=>!term||[b.name,b.phone,b.reference,b.city].some(v=>v.toLocaleLowerCase().includes(term)));
 const go=(n:number)=>D(current.plus({days:n}).toISODate()!);
 const gotoDay=(iso:string)=>{sessionStorage.setItem('ls-planning-date',iso);location.assign('/admin/planning');};
 useEffect(()=>{if(view!=='planning')return;try{const v=sessionStorage.getItem('ls-planning-date');if(v){sessionStorage.removeItem('ls-planning-date');D(v);}}catch{}},[view]);
 const plans=rows.filter(active).filter(b=>overlaps(b,{startAt:current.toMillis(),endAt:current.plus({days:1}).toMillis()}));
 const todayKey=today.toISODate();const agendaRows=rows.filter(active).filter(b=>overlaps(b,{startAt:current.toMillis(),endAt:current.plus({days:1}).toMillis()}));
 return <div className="admin-shell"><aside><a href="/admin" className="admin-brand"><img src="/brand/logo.webp" width={124} height={55} alt="La Sangria"/><small>ESPACE GESTION</small></a><nav>{nav.map(([href,label,icon])=><a key={href} aria-current={(view==='overview'?href==='/admin':href.endsWith('/'+view))?'page':undefined} href={href}><span aria-hidden="true">{icon}</span>{label}</a>)}</nav><button className="logout" onClick={async()=>{try{await api('logout','POST',{});location.replace('/admin/login');}catch(e){if(!expire(e))N('Déconnexion impossible. Réessayez.');}}}>Déconnexion</button></aside>
 <main className="admin-main"><header className="admin-head"><div><p className="kicker">La Sangria / Gestion</p><h1>{nav.find(([h])=>view==='overview'?h==='/admin':h.endsWith('/'+view))?.[1]}</h1>{view!=='parametres'&&<p>{updated?'Dernière mise à jour : '+updated+' · Heure de Tunis':initial?'Chargement…':'Heure de Tunis'}</p>}</div>{view!=='parametres'&&<button className="btn" onClick={add}>+ Nouvelle demande</button>}</header>{note&&<p className="error" role="alert">{note}</p>}{quickError&&<p className="error" role="alert">{quickError}</p>}{view!=='parametres'&&<div role="status" className={feedback?"quick-feedback":undefined}>{feedback}</div>}
 {view==='parametres'&&<AccessCodeSettings/>}
 {view==='overview'&&summary&&<><div className="metrics">{[['En attente',summary.counts.pending],['Aujourd’hui',summary.counts.today],['À venir, 7 jours',summary.counts.week],['Confirmées ce mois',summary.counts.confirmed]].map(([label,v])=><div key={label}><span>{label}</span><strong>{v}</strong></div>)}</div><section className="admin-section"><h2>Demandes en attente</h2><p>Appelez le client, puis confirmez ou refusez la demande.</p><Rows rows={summary.pending??[]} open={open} quick={quick}/>{summary.counts.pending>(summary.pending?.length??0)&&<a href="/admin/reservations?status=pending">Voir les autres demandes ↗</a>}</section><section className="admin-section"><h2>Agenda du jour</h2><Rows rows={summary.today} open={open} quick={quick}/></section><section className="admin-section"><h2>Les sept prochains jours</h2><Rows rows={summary.upcoming} open={open} quick={quick}/></section><section className="admin-section"><h2>Activité récente</h2><History rows={summary.recent}/></section></>}
 {['reservations','historique'].includes(view)&&<><div className="filters"><label>Du<input type="date" value={start} onChange={e=>Start(e.target.value)}/></label><label>Au (exclu)<input type="date" value={end} onChange={e=>End(e.target.value)}/></label>
 {view==='reservations'?<><label>Statut<select value={status} onChange={e=>Status(e.target.value)}><option value="">Tous</option>{Object.entries(statuses).map(([s,l])=><option key={s} value={s}>{l}</option>)}</select></label><label>Trier par<select value={sort} onChange={e=>Sort(e.target.value)}><option value="startAt">Date d’événement</option><option value="createdAt">Date de réception</option></select></label><label>Recherche<input placeholder="Nom, téléphone ou référence" value={filter} onChange={e=>F(e.target.value)}/></label><label className="check"><input type="checkbox" checked={archive} onChange={e=>Archive(e.target.checked)}/> Inclure les archives</label></>:<label>Action<select value={activity} onChange={e=>Activity(e.target.value)}><option value="">Toutes</option>{Object.entries(actions).map(([s,l])=><option key={s} value={s}>{l}</option>)}</select></label>}</div>
 <section className="admin-section">{view==='reservations'?<Rows rows={listed} open={open} quick={quick}/>:<History rows={events}/>}</section>{cursor&&<button className="btn alt" onClick={()=>fetchPage(cursor).catch(e=>{if(!expire(e))N(e.message);})}>Charger la suite</button>}</>}
 {view==='planning'&&<><div className="filters time-nav"><button aria-label="Jour précédent" onClick={()=>go(-1)}>←</button><label>Jour<input type="date" value={selected} onChange={e=>{if(e.target.value)D(e.target.value);}}/></label><button aria-label="Jour suivant" onClick={()=>go(1)}>→</button><button onClick={()=>D(todayKey!)}>Aujourd’hui</button></div><section className="admin-section"><h2>{displayDate}</h2><div className="legend"><span className="badge pending">En attente</span><span className="badge confirmed">Confirmée</span><span className="badge completed">Terminée</span></div>
 <div className="timeline-scroll" ref={track}><div className="timeline"><div className="hours">{Array.from({length:24},(_,i)=><span key={i}>{('0'+i).slice(-2)} h</span>)}</div>
 {selected===todayKey&&<i className="now" style={{left:(clock-current.toMillis())/864000+'%'}} aria-hidden="true"/>}
 {plans.map(b=>{const s=current.toMillis(),t=current.plus({days:1}).toMillis(),left=Math.max(0,(b.startAt-s)/(t-s)*100),width=(Math.min(t,b.endAt)-Math.max(s,b.startAt))/(t-s)*100,collision=b.status==='confirmed'&&plans.some(x=>x.id!==b.id&&x.status==='confirmed'&&overlaps(x,b));return <div className="lane" key={b.id}><button className={'bar '+b.status+(collision?' collision':'')} title={b.name+' · '+hours(b)+(collision?' · chevauchement':'')} style={{left:left+'%',width:width+'%'}} onClick={()=>open(b.id)}>{b.startAt<s?'‹ ':''}{b.name}{b.endAt>t?' ›':''}{collision?' ⚠':''}</button></div>;})}</div></div><Rows rows={plans} open={open} quick={quick}/></section></>}
 {view==='calendrier'&&<><div className="filters time-nav"><button aria-label="Période précédente" onClick={()=>D((week?current.minus({weeks:1}):current.minus({months:1})).toISODate()!)}>←</button><strong>{current.setLocale('fr-TN').toFormat(week?"'Semaine' WW · yyyy":'LLLL yyyy')}</strong><button aria-label="Période suivante" onClick={()=>D((week?current.plus({weeks:1}):current.plus({months:1})).toISODate()!)}>→</button><button onClick={()=>D(todayKey!)}>Aujourd’hui</button><button aria-pressed={week} onClick={()=>{W(!week);Agenda(true);}}>{week?'Voir le mois':'Voir la semaine'}</button></div>
 <div className={'calendar '+(agenda?'show-grid':'')}>{['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(d=><strong key={d}>{d}</strong>)}{calendar.days.map(d=>{const key=d.toISODate()!,r=rows.filter(active).filter(b=>overlaps(b,{startAt:d.toMillis(),endAt:d.plus({days:1}).toMillis()}));return <button aria-pressed={key===selected} className={(key===todayKey?'today ':'')+(d.month!==current.month?'outside':'')} key={key} onClick={()=>D(key)}><b>{d.day}</b>{r.slice(0,2).map(x=><small key={x.id}>{dateText(x).split(' · ')[1]} {x.name}</small>)}{r.length>2&&<small>+{r.length-2}</small>}</button>;})}</div>
 <section className="admin-section"><h2>Agenda · {displayDate}</h2><Rows rows={agendaRows} open={open} quick={quick}/><button className="btn alt" onClick={()=>gotoDay(selected)}>Voir le planning du jour</button></section></>}
 </main>
 <dialog className="bookingdialog admin-dialog" ref={m} aria-label={modal==='new'?'Nouvelle demande':'Détail de la demande'} onClose={()=>panelOrigin.current?.focus()} onCancel={e=>{e.preventDefault();close();}}>
 <button className="close" onClick={close} aria-label="Fermer">×</button>
 {modal&&<form onSubmit={save}><p className="kicker">{detail&&modal==='detail'?detail.booking.reference:'Saisie manuelle'}</p><h2>{modal==='new'?'Nouvelle demande':'Réservation'}</h2>
 {modal==='detail'&&detail&&<div className="legend"><Badge b={detail.booking}/><a href={'tel:'+detail.booking.phone}>Appeler le client</a><span>Version {detail.booking.version}</span><QuickActions booking={detail.booking} actions={quick}/></div>}
 <Fields v={form} set={v=>{viewDirty.current=true;if(modal==='new'&&dError)editId.current=crypto.randomUUID();S(v);}} mode="all"/>
 {modal==='new'?<><label>Source<select value={manualSource} onChange={e=>{if(dError)editId.current=crypto.randomUUID();Source(e.target.value);}}><option value="phone">Téléphone</option><option value="instagram">Instagram</option><option value="other">Autre</option></select></label><label className="check"><input required type="checkbox" checked={consent} onChange={e=>Consent(e.target.checked)}/> Le client a été informé du traitement de sa demande.</label></>:detail&&<><label>Statut<select value={change} onChange={e=>{viewDirty.current=true;Change(e.target.value);}}><option value="">Ne pas modifier</option>{nextStatuses[detail.booking.status].map(s=><option key={s} value={s}>{statuses[s]}</option>)}</select></label><label>Notes internes<textarea maxLength={1000} value={adminNotes} onChange={e=>{viewDirty.current=true;Notes(e.target.value);}}/></label><label>Motif (réouverture ou correction)<input maxLength={500} value={reason} onChange={e=>{viewDirty.current=true;Reason(e.target.value);}}/></label></>}
 {dError&&<p className="error" role="alert">{dError}</p>}<div className="formactions">{modal==='detail'&&detail&&<button type="button" className="btn alt" disabled={saving} onClick={e=>save(e,!detail.booking.archived)}>{detail.booking.archived?'Désarchiver':'Archiver'}</button>}<button className="btn" disabled={saving}>{saving?'Enregistrement…':'Enregistrer'}</button></div>
 {modal==='detail'&&detail&&<div className="admin-section"><h3>Historique de la demande</h3><History rows={detail.history}/></div>}</form>}
 </dialog></div>;
}
