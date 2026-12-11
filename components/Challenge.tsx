'use client';
import Script from 'next/script';
import {useEffect,useRef,useState} from 'react';
export function Challenge({action,setToken,cycle}:{action:string;setToken:(s:string)=>void;cycle:number}){
 const key=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,host=useRef<HTMLDivElement>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{type TS={render:(e:HTMLElement,v:Record<string,unknown>)=>string;remove:(id:string)=>void};const svc=(window as Window&{turnstile?:TS}).turnstile;
 if(!key||!ready||!host.current||!svc)return;
 const id=svc.render(host.current,{sitekey:key,action,language:'fr',callback:setToken,'expired-callback':()=>setToken(''),'error-callback':()=>setToken('')});return()=>svc.remove(id);
 },[key,ready,action,setToken,cycle]);
 return key?<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={()=>setReady(true)}/><div ref={host}/></>:null;
}
