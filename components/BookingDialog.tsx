'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
const BookingForm=dynamic(()=>import('./Booking').then(m=>m.BookingForm),{ssr:false,loading:()=> <p role="status">Chargement du formulaire…</p>});
export function BookingDialog({enabled}:{enabled:boolean}){const d=useRef<HTMLDialogElement>(null),origin=useRef<HTMLElement|null>(null),dirty=useRef(false);const [instance,I]=useState(0),[active,Activate]=useState(false);
 useEffect(()=>{const open=(e:MouseEvent)=>{if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;const a=(e.target as Element)?.closest('a[href="/reservation"]') as HTMLElement|null;if(!a||!d.current||d.current.open)return;e.preventDefault();origin.current=a;Activate(true);d.current.showModal();};document.addEventListener('click',open);return()=>document.removeEventListener('click',open);},[]);
 const close=()=>{if(!dirty.current||window.confirm('Fermer et abandonner votre demande ?'))d.current?.close();};
 return <dialog ref={d} className="bookingdialog" aria-label="Demande de réservation" onCancel={e=>{e.preventDefault();close();}} onClose={()=>{dirty.current=false;Activate(false);I(x=>x+1);origin.current?.focus();}}><button className="close" aria-label="Fermer le formulaire" onClick={close}>×</button>{active&&<BookingForm key={instance} enabled={enabled} markDirty={v=>{dirty.current=v;}}/>}</dialog>;
}
