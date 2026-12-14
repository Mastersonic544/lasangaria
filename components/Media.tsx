'use client';

import {useEffect, useRef, useState} from 'react';

export type Variant = {path:string;width:number;height:number;bytes:number};
export type Asset = {id:string;type:'image'|'video';approved:boolean;role:string;title:string;description:string;alt:string;variants:Variant[];poster?:Variant;focal?:string};

export function Photo({asset,sizes='(max-width: 760px) 100vw, 50vw'}:{asset:Asset;sizes?:string}){
  const image = asset.variants.at(-1)!;
  return <img src={image.path} width={image.width} height={image.height}
    srcSet={asset.variants.map(variant => `${variant.path} ${variant.width}w`).join(', ')} sizes={sizes}
    alt={asset.alt} loading="lazy" decoding="async" style={{objectPosition:asset.focal}}/>;
}

export function Reveal(){
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-reveal]'))
      .filter(node => node.getBoundingClientRect().top >= window.innerHeight);
    const observer = new IntersectionObserver(entries => {
      for(const entry of entries){
        if(!entry.isIntersecting) continue;
        entry.target.classList.remove('awaiting-reveal');
        observer.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -9% 0px'});
    for(const node of nodes){
      node.classList.add('awaiting-reveal');
      observer.observe(node);
    }
    return () => {
      observer.disconnect();
      nodes.forEach(node => node.classList.remove('awaiting-reveal'));
    };
  }, []);
  useEffect(() => {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      if(sessionStorage.getItem('ls-intro')) return;
      sessionStorage.setItem('ls-intro', '1');
    } catch {return;}
    setVisible(true);
    const hero = document.querySelector<HTMLImageElement>('.hero-scene img');
    let mounted = true;
    const hide = () => {if(mounted) setVisible(false);};
    const short = setTimeout(() => {void hero?.decode().then(hide, hide);}, 360);
    const timeout = setTimeout(hide, 750);
    return () => {mounted = false;clearTimeout(short);clearTimeout(timeout);};
  }, []);
  return visible && <div className="intro nautilus-intro" aria-hidden="true"><img alt="" src="/brand/nautilus.png" width={126} height={118}/></div>;
}

export function Gallery({photos}:{photos:Asset[]}){
  const box = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const touch = useRef(0);
  const [position, setPosition] = useState(-1);
  const [limit, setLimit] = useState(8);
  const shift = (step:number) => setPosition(index => index < 0 ? index : (index + step + photos.length) % photos.length);
  const selected = photos[position];
  if(!photos.length) return null;

  return <section className="wrap photo-section" id="galerie">
    <h2 data-scroll-reveal="heading">Galerie des cocktails La Sangria</h2>
    <div className="masonry" data-scroll-reveal="image">{photos.slice(0,limit).map((asset,index) => (
      <button key={asset.id} type="button" aria-label={`Agrandir la photo ${index + 1} : ${asset.alt}`}
        onClick={event => {trigger.current = event.currentTarget;setPosition(index);box.current?.showModal();}}>
        <Photo asset={asset} sizes="(max-width: 760px) 46vw, 32vw"/>
      </button>
    ))}</div>
    {limit < photos.length && <button className="btn alt brand-button" type="button" onClick={() => {
      const gallery = box.current?.closest('section');
      setLimit(limit + 8);
      requestAnimationFrame(() => gallery?.querySelectorAll<HTMLButtonElement>('.masonry button')[limit]?.focus());
    }}>Voir plus de photos</button>}
    <dialog ref={box} className="lightbox" aria-label="Galerie agrandie"
      onClose={() => {setPosition(-1);trigger.current?.focus();}}
      onKeyDown={event => {
        if(event.key === 'ArrowRight') {event.preventDefault();shift(1);}
        if(event.key === 'ArrowLeft') {event.preventDefault();shift(-1);}
      }}
      onTouchStart={event => {touch.current = event.touches[0].clientX;}}
      onTouchEnd={event => {
        const delta = event.changedTouches[0].clientX - touch.current;
        if(Math.abs(delta) > 50) shift(delta < 0 ? 1 : -1);
      }}>
      <button className="close" type="button" aria-label="Fermer la galerie" onClick={() => box.current?.close()}>×</button>
      {selected && <><Photo asset={selected} sizes="94vw"/>
        <div className="lightbox-nav">
          <button type="button" onClick={() => shift(-1)}>Précédente</button>
          <p aria-live="polite">{position + 1} / {photos.length}</p>
          <button type="button" onClick={() => shift(1)}>Suivante</button>
        </div>
      </>}
    </dialog>
  </section>;
}

export function Film({asset}:{asset:Asset}){
  const [quality, setQuality] = useState(-1);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if(!video.current) return;
    const element = video.current;
    const observer = new IntersectionObserver(([entry]) => {
      if(!entry.isIntersecting && !document.fullscreenElement) element.pause();
    });
    observer.observe(element);
    const onVisibility = () => {if(document.hidden) element.pause();};
    document.addEventListener('visibilitychange', onVisibility);
    return () => {observer.disconnect();document.removeEventListener('visibilitychange',onVisibility);};
  }, [quality]);

  return <figure className="editorial-film" data-scroll-reveal="item">
    {quality < 0 ? <button type="button" className="film-poster" aria-label={`Lire la vidéo : ${asset.title}`} onClick={() => {
      const network = (navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
      setQuality(network?.saveData || /2g/.test(network?.effectiveType ?? '') ? 0 : asset.variants.length - 1);
    }}>
      {asset.poster && <img src={asset.poster.path} alt={asset.alt || asset.description || asset.title} width={asset.poster.width} height={asset.poster.height} loading="lazy"/>}
      <span className="btn brand-button">Lire la vidéo</span>
    </button> : <video ref={video} controls autoPlay muted playsInline preload="none" poster={asset.poster?.path}
      width={asset.variants[quality].width} height={asset.variants[quality].height} src={asset.variants[quality].path}
      aria-label={asset.title} onPlay={event => {
        document.querySelectorAll('video').forEach(item => {if(item !== event.currentTarget) item.pause();});
      }}/>}
    <figcaption><div className="film-caption-title">{asset.title}</div>{asset.description && <p>{asset.description}</p>}</figcaption>
  </figure>;
}
