import {BookingDialog} from '@/components/BookingDialog';
import {Hero, DrinkImage} from '@/components/Hero';
import {Gallery, Photo, Film, Reveal, type Asset} from '@/components/Media';
import {SocialLinks} from '@/components/SocialLinks';
import {brand, drinks, faq, partners, testimonials} from '@/content/site';
import {liveReady} from '@/lib/config';
import data from '@/content/media.json';
import './public-site.css';

const media = (data as Asset[]).filter(asset => asset.approved && asset.variants.length);
const photos = media.filter(asset => asset.type === 'image' && asset.alt);
const films = media.filter(asset => asset.type === 'video');
const servicePhoto = photos.find(asset => asset.role === 'stand') ?? photos[2];

export default function Home(){
  const schema = {'@context':'https://schema.org','@type':'Service',name:'La Sangria',serviceType:'Bar mobile à cocktails sans alcool pour événements',provider:{'@type':'Organization',name:'La Sangria',telephone:brand.phone,sameAs:[brand.instagram]}};
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>
    <Reveal/>
    <BookingDialog enabled={liveReady()}/>
    <a className="skip" href="#main">Aller au contenu</a>
    <main id="main" className="public-site">
      <Hero/>
      {partners.length > 0 && <section className="partners" aria-labelledby="partners-heading">
        <h2 id="partners-heading">Ils nous ont fait confiance</h2>
        <div className="partner-track">{[false, true].map(duplicate => <ul key={String(duplicate)} aria-hidden={duplicate}>
          {partners.map(partner => <li key={partner.name}><img src={partner.logo} alt={partner.name} loading="lazy"/></li>)}
        </ul>)}</div>
      </section>}
      <section className="wrap service" id="evenements">
        <div className="service-text" data-scroll-reveal="heading">
          <h2>Un bar mobile<br/>pour vos événements</h2>
          <p>Nous installons le bar sur le lieu de votre événement. Notre équipe prépare et sert les cocktails sur place, sans alcool, pour tous vos invités.</p>
          <ul className="event-list">{brand.events.map(item => <li key={item}>{item}</li>)}</ul>
          <div className="availability"><h3>Disponibilités</h3><p>{brand.availability}</p></div>
        </div>
        {servicePhoto && <figure className="service-photo" data-scroll-reveal="image"><Photo asset={servicePhoto} sizes="(max-width: 760px) 90vw, 42vw"/></figure>}
      </section>
      <section className="signature" aria-labelledby="cocktails-heading">
        <div className="wrap"><h2 id="cocktails-heading" data-scroll-reveal="heading">Nos cocktails</h2></div>
        <div className="drink-menu">
          {drinks.map(drink => <figure key={drink.id} data-scroll-reveal="item" style={{backgroundColor: drink.color}}>
            <DrinkImage drink={drink}/>
            <figcaption>{drink.name}{drink.ingredients && <small>{drink.ingredients}</small>}</figcaption>
          </figure>)}
        </div>
      </section>
      {films.length > 0 && <section className="screening" id="films"><div className="wrap"><h2 data-scroll-reveal="heading">En vidéo</h2>
        <div className="film-strip">{films.map(asset => <Film key={asset.id} asset={asset}/>)}</div>
      </div></section>}
      <Gallery photos={photos}/>
      {testimonials.length > 0 && <section className="wrap testimonials"><h2>Témoignages</h2>
        {testimonials.map(item => <figure key={item.quote}><blockquote>{item.quote}</blockquote><figcaption>{item.attribution}</figcaption></figure>)}
      </section>}
      <section id="contact" className="contact-section">
        <div className="wrap contact-layout">
          <div>
            <h2 data-scroll-reveal="heading">Contact</h2>
            <a className="contact-phone" href={`tel:${brand.phone}`}>{brand.displayPhone}</a>
            <SocialLinks/>
            <a className="btn brand-button" href="/reservation">Demander une réservation</a>
          </div>
          <div className="faq" data-scroll-reveal="image">
            <h3>Questions fréquentes</h3>
            {faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
        </div>
      </section>
    </main>
    <footer className="wrap public-footer">
      <a href="/" aria-label="La Sangria, accueil"><img src={brand.logo} alt="" width={134} height={59}/></a>
      <a href="/confidentialite">Confidentialité</a>
    </footer>
  </>;
}
