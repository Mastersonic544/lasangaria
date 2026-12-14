'use client';

import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {brand, drinks, type Drink} from '@/content/site';

export function DrinkImage({drink, priority=false}:{drink:Drink;priority?:boolean}){
  const path = `/media/hero/cocktails/${drink.id}`;
  return <picture>
    <source media="(max-width: 760px)" srcSet={`${path}-mobile.webp`}/>
    <img src={`${path}.webp`} width={620} height={760} alt={drink.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}/>
  </picture>;
}

export function Hero(){
  const section = useRef<HTMLElement>(null);
  const [showcase, setShowcase] = useState<{index:number; phase:'still'|'leaving'|'entering'}>({index:0, phase:'still'});
  const [canPlay, setCanPlay] = useState(false);
  const {index, phase} = showcase;

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
    let visible = true;
    const sync = () => {
      const active = visible && !document.hidden && !motion.matches && !connection?.saveData;
      setCanPlay(active);
      if(!active) setShowcase(state => state.phase === 'still' ? state : {...state,phase:'still'});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.15;
      sync();
    }, {threshold: 0.15});
    if(section.current) observer.observe(section.current);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if(!canPlay || phase === 'leaving' || drinks.length < 2) return;
    const next = (index + 1) % drinks.length;
    const asset = new Image();
    const mobile = matchMedia('(max-width: 760px)').matches;
    asset.src = `/media/hero/cocktails/${drinks[next].id}${mobile ? '-mobile' : ''}.webp`;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try { await asset.decode(); } catch { return; }
      if(cancelled) return;
      setShowcase({index,phase:'leaving'});
    }, 5700);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [canPlay, index, phase]);

  const drink = drinks[index];
  function move(event:PointerEvent<HTMLElement>){
    if(!canPlay || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--px', `${(event.clientX - box.left) / box.width - .5}`);
    event.currentTarget.style.setProperty('--py', `${(event.clientY - box.top) / box.height - .5}`);
  }

  return <section className="cocktail-hero" ref={section} aria-label="La Sangria, bar mobile à cocktails sans alcool" data-moving={canPlay} data-phase={phase}
    onPointerMove={move} onPointerLeave={event => {event.currentTarget.style.removeProperty('--px');event.currentTarget.style.removeProperty('--py');}}>
    <picture className="hero-scene">
      <source media="(max-width: 760px)" srcSet="/media/hero/mobile/scene.webp"/>
      <img src="/media/hero/desktop/scene.webp" alt="Réception en plein air avec des invités près du bar à cocktails" width={1600} height={900} fetchPriority="high"/>
    </picture>
    {['stand','guests'].map(layer => <picture key={layer} aria-hidden="true" className={`hero-layer hero-${layer}`}>
      <source media="(max-width: 760px)" srcSet={`/media/hero/mobile/${layer}.webp`}/>
      <img src={`/media/hero/desktop/${layer}.webp`} alt="" width={1600} height={900} fetchPriority="low"/>
    </picture>)}
    <div className="hero-shade"/>
    <div className="drink-stage">
      <span className="drink-shadow"/>
      <div key={drink.id} className="hero-drink" onAnimationEnd={event => {
        if(event.target !== event.currentTarget || event.animationName !== 'drink-out') return;
        setShowcase(state => state.phase === 'leaving'
          ? {index:(state.index + 1) % drinks.length,phase:'entering'}
          : state);
      }}><div className="drink-idle"><DrinkImage drink={drink} priority/></div></div>
    </div>
    <img className="hero-foreground" aria-hidden="true" src="/media/hero/foreground.webp" alt="" width={1200} height={800}/>
    <div className="hero-content">
      <img className="hero-logo" src={brand.logoOnDark} alt="La Sangria Cocktail Studio" width={300} height={133}/>
      <div className="hero-name"><div className="hero-name-mask"><div className="hero-drink-title" key={drink.id}>{drink.name}</div></div>
        {drink.ingredients && <p key={drink.ingredients}>{drink.ingredients}</p>}
      </div>
      <a className="btn brand-button" href="/reservation" lang="en" aria-label="Get in touch: request a mobile cocktail bar booking">Get in touch</a>
    </div>
    <div className="alcohol-sticker" lang="en"><strong>100%</strong><span>Alcohol<br/>free</span></div>
  </section>;
}
