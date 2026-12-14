import {pageMetadata, serviceData, occasions, safeJsonLd} from '@/lib/seo';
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

export const metadata = pageMetadata('/', 'Bar mobile à cocktails sans alcool en Tunisie | La Sangria', 'Bar mobile sans alcool en Tunisie pour mariages, anniversaires et événements universitaires. Cocktails préparés sur place.');

export default function Home(){
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(serviceData())}}/>
    <Reveal/>
    <BookingDialog enabled={liveReady()}/>
    <a className="skip" href="#main">Aller au contenu</a>
    <main id="main" className="public-site">
      <Hero/>
      {partners.length > 0 && <section className="partners" aria-labelledby="partners-heading">
        <h2 id="partners-heading">Ils nous ont fait confiance</h2>
        <div className="partner-track">{[false, true].map(duplicate => <ul key={String(duplicate)} aria-hidden={duplicate}>
          {partners.map(partner => <li key={partner.name}><img src={partner.logo} alt={duplicate ? '' : partner.name} loading="lazy"/></li>)}
        </ul>)}</div>
      </section>}
      <section className="wrap service" id="evenements">
        <div className="service-text" data-scroll-reveal="heading">
          <h1>Bar mobile<br/>{' '}pour vos événements</h1>
          <h2 className="service-subheading">Bar à cocktails sans alcool en Tunisie</h2>
          <p>La Sangria apporte son bar mobile sur le lieu de votre réception. Notre équipe installe le bar, prépare les mocktails devant vos invités et assure le service pendant le créneau convenu.</p>
          <ul className="event-list">
            <li><h2>Bar mobile pour mariages</h2><p>Des cocktails sans alcool pour accueillir vos invités au vin d’honneur ou pendant la réception.</p></li>
            <li><h2>Anniversaires et fêtes privées</h2><p>Un bar à mocktails à domicile ou en salle, adapté à l’horaire de votre fête.</p></li>
            <li><h2>Événements de clubs universitaires</h2><p>Un service sans alcool pour les journées associatives, rencontres et soirées étudiantes.</p></li>
            <li><h2>Événements d’entreprise</h2><p>Des cocktails préparés sur place pour une réception d’équipe ou un événement professionnel.</p></li>
          </ul>
          <div className="availability"><strong className="availability-label">Vérifier votre date</strong><p>{brand.availability}</p></div>
        </div>
        {servicePhoto && <figure className="service-photo" data-scroll-reveal="image"><Photo asset={servicePhoto} sizes="(max-width: 760px) 90vw, 42vw"/></figure>}
      </section>
      <section className="signature" aria-labelledby="cocktails-heading">
        <div className="wrap"><h2 id="cocktails-heading" data-scroll-reveal="heading">Notre carte de cocktails sans alcool</h2></div>
        <div className="drink-menu">
          {drinks.map(drink => <figure key={drink.id} data-scroll-reveal="item" style={{backgroundColor: drink.color}}>
            <DrinkImage drink={drink}/>
            <figcaption>{drink.name}{drink.ingredients && <small>{drink.ingredients}</small>}</figcaption>
          </figure>)}
        </div>
      </section>
      {films.length > 0 && <section className="screening" id="films"><div className="wrap"><h2 data-scroll-reveal="heading">Préparation et service des cocktails en vidéo</h2>
        <div className="film-strip">{films.map(asset => <Film key={asset.id} asset={asset}/>)}</div>
      </div></section>}
      <Gallery photos={photos}/>
      {testimonials.length > 0 && <section className="wrap testimonials"><h2>Témoignages</h2>
        {testimonials.map(item => <figure key={item.quote}><blockquote>{item.quote}</blockquote><figcaption>{item.attribution}</figcaption></figure>)}
      </section>}
      <section id="contact" className="contact-section">
        <div className="wrap contact-layout">
          <div>
            <h2 data-scroll-reveal="heading">Réserver un bar mobile pour votre événement</h2>
            <a className="contact-phone" href={`tel:${brand.phone}`}>{brand.displayPhone}</a>
            <SocialLinks/>
            <a className="btn brand-button" href="/reservation">Vérifier la disponibilité du bar mobile</a>
          </div>
          <div className="faq" data-scroll-reveal="image">
            <h2>Questions sur le service et la réservation</h2>
            {faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
        </div>
      </section>
    </main>
    <footer className="wrap public-footer">
      <a href="/"><img src={brand.logo} alt="La Sangria, accueil" width={134} height={59}/></a>
      <nav aria-label="Occasions et informations">{occasions.map(item => <a key={item.path} href={item.path}>{item.footerLabel}</a>)}<a href="/confidentialite">Politique de confidentialité</a></nav>
    </footer>
  </>;
}
