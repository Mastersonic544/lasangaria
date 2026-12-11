'use client';
import {useEffect,useRef,useState} from 'react';
const logo='/brand/logo.webp';
function ActionIcon({play=false}:{play?:boolean}){
 return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" focusable="false">{play?<path d="M5 2.8v10.4l8-5.2z" fill="currentColor"/>:<path d="M3.5 12.5l9-9m-7 0h7v7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>}</svg>;
}
export type Variant={path:string;width:number;height:number;bytes:number};
export type Asset={id:string;type:'image'|'video';approved:boolean;role:string;title:string;description:string;alt:string;variants:Variant[];poster?:Variant;focal?:string};
export function Photo({asset,priority=false,sizes='(max-width: 700px) 100vw, 50vw'}:{asset:Asset;priority?:boolean;sizes?:string}){
 const v=asset.variants.at(-1)!;return <img src={v.path} width={v.width} height={v.height} srcSet={asset.variants.map(x=>x.path+' '+x.width+'w').join(',')} sizes={sizes} alt={asset.alt} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding={priority?"sync":"async"} style={{objectPosition:asset.focal}}/>;
}
export function Reveal(){const [show,setShow]=useState(false);useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;try{if(sessionStorage.getItem('ls-intro'))return;sessionStorage.setItem('ls-intro','1');}catch{return;}
 setShow(true);const timeout=setTimeout(()=>setShow(false),600);return()=>clearTimeout(timeout);
 },[]);return show?<div className="intro" aria-hidden="true"><img alt="" src={logo}/></div>:null;}
export function Gallery({photos}:{photos:Asset[]}){
 const host=useRef<HTMLDivElement>(null),[shown,Show]=useState(false);
 useEffect(()=>{const target=host.current;if(!target||shown)return;
 if(!('IntersectionObserver' in window)){Show(true);return;}
 const watcher=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){Show(true);watcher.disconnect();}},{rootMargin:'100px'});
 watcher.observe(target);return()=>watcher.disconnect();},[shown]);
 return photos.length?<div ref={host} id="galerie" className="gallery-anchor">{shown?<GalleryBody photos={photos}/>:<div className="wrap panel"><p className="kicker">02 / En images</p><h2>L’expérience La Sangria</h2></div>}</div>:null;
}
function GalleryBody({photos}:{photos:Asset[]}){
 const rail=useRef<HTMLDivElement>(null),box=useRef<HTMLDialogElement>(null),touch=useRef(0);
 const [active,setActive]=useState(0),[pos,setPos]=useState(-1),[limit,setLimit]=useState(8);
 const to=(i:number)=>{const ix=Math.min(photos.length-1,Math.max(0,i));const parent=rail.current;const child=parent?.children[ix] as HTMLElement|undefined;if(parent&&child)parent.scrollTo({left:child.offsetLeft-parent.offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});setActive(ix);};
 const shift=(step:number)=>setPos(x=>(x+step+photos.length)%photos.length);
 useEffect(()=>{const d=box.current;if(pos>=0&&!d?.open)d?.showModal();if(pos<0&&d?.open)d.close();},[pos]);
 if(!photos.length)return null;
 return <><section className="wrap panel gallery-feature" aria-label="Galerie de cocktails"><div className="sectiontop"><div><p className="kicker">02 / En images</p><h2>L’expérience La Sangria</h2></div><div className="controls"><button aria-label="Image précédente" disabled={active===0} onClick={()=>to(active-1)}>←</button><span aria-live="polite">{active+1} / {photos.length}</span><button aria-label="Image suivante" disabled={active===photos.length-1} onClick={()=>to(active+1)}>→</button></div></div>
 <div className="rail" ref={rail} aria-label="Photos à faire défiler" tabIndex={0} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();to(active+(e.key==='ArrowLeft'?-1:1));}}} onScroll={()=>{const el=rail.current;if(el)setActive(Array.from(el.children).reduce((i,n,k)=>Math.abs((n as HTMLElement).offsetLeft-el.offsetLeft-el.scrollLeft)<Math.abs((el.children[i] as HTMLElement).offsetLeft-el.offsetLeft-el.scrollLeft)?k:i,0));}}>{photos.map((a,i)=><button key={a.id} onClick={()=>setPos(i)} aria-label={'Voir '+a.title}><Photo asset={a} sizes="(max-width: 700px) 83vw, (max-width: 1024px) 54vw, 610px"/><span><small>{String(i+1).padStart(2,"0")}</small>{a.title}<b><ActionIcon/></b></span></button>)}</div>
 <div className="gallery-progress" aria-hidden="true"><i style={{width:100*(active+1)/photos.length+"%"}}/></div><div className="thumbs">{photos.map((a,i)=><button key={a.id} aria-label={'Aller à '+a.title} aria-current={i===active?'true':undefined} onClick={()=>to(i)}><Photo asset={a} sizes="64px"/></button>)}</div><a className="btn" href="/reservation">Réserver mon événement <span>↗</span></a></section>
 <section className="wrap panel gallery-carnet"><p className="kicker">Carnet visuel</p><h2>Un aperçu de notre univers</h2><div className="mood">{photos.slice(0,limit).map((a,i)=><button key={a.id} onClick={()=>setPos(i)} aria-label={'Agrandir '+a.title}><Photo asset={a} sizes="(max-width: 700px) 50vw, 25vw"/></button>)}</div>{limit<photos.length&&<button className="btn alt" onClick={()=>setLimit(x=>x+8)}>Voir plus</button>} <a className="under" href="https://www.instagram.com/lasangriaa.tn" target="_blank" rel="noreferrer">Voir sur Instagram ↗</a></section>
 <dialog className="lightbox" ref={box} aria-label="Galerie agrandie" onClose={()=>setPos(-1)} onKeyDown={e=>{if(e.key==='ArrowRight')shift(1);if(e.key==='ArrowLeft')shift(-1);}} onTouchStart={e=>{touch.current=e.touches[0].clientX;}} onTouchEnd={e=>{const delta=e.changedTouches[0].clientX-touch.current;if(Math.abs(delta)>55)shift(delta<0?1:-1);}}>{pos>=0&&<><button className="close" aria-label="Fermer la galerie" onClick={()=>setPos(-1)}>×</button><Photo asset={photos[pos]} sizes="90vw"/><div className="controls"><button aria-label="Image précédente" onClick={()=>shift(-1)}>←</button><p>{photos[pos].title} · {pos+1} / {photos.length}</p><button aria-label="Image suivante" onClick={()=>shift(1)}>→</button></div><p>{photos[pos].description}</p></>}</dialog></>;
}
export function Films({films}:{films:Asset[]}){
 const [active,setActive]=useState(0),[playing,setPlaying]=useState(false);
 const item=films[active];
 const change=(i:number)=>{setActive(i);setPlaying(false);};
 if(!item)return null;
 return <section className="wrap panel films" id="films" aria-labelledby="films-title">
  <div>
   <p className="kicker">03 / En mouvement</p>
   <h2 id="films-title">Le bar en action.</h2>
   <p>Trois instants au comptoir, à regarder sans le son.</p>
   <div className="film-list" aria-label="Choisir un film">{films.map((film,i)=><button key={film.id} type="button" aria-pressed={active===i} onClick={()=>change(i)}><small>{String(i+1).padStart(2,'0')}</small><span>{film.title}</span><ActionIcon/></button>)}</div>
  </div>
  <figure className="film-feature" key={item.id}>
   <div className="film-screen">{playing?<video controls autoPlay muted playsInline preload="none" poster={item.poster?.path} src={item.variants[0].path} aria-label={item.title}/>:<button type="button" className="poster" aria-label={'Lire '+item.title} onClick={()=>setPlaying(true)}>{item.poster&&<img src={item.poster.path} alt={item.alt} width={item.poster.width} height={item.poster.height} loading="lazy"/>}<span><ActionIcon play/></span></button>}</div>
   <figcaption><strong>{item.title}</strong><span>{item.description}</span></figcaption>
  </figure>
 </section>;
}
