import {notFound} from 'next/navigation';
import {brand} from '@/content/site';
import {occasions,pageMetadata,safeJsonLd,serviceData} from '@/lib/seo';
import './occasion.css';

type Props = {params:Promise<{occasion:string}>};
const getOccasion = (slug:string) => occasions.find(item => item.path === '/' + slug);
export const dynamicParams=false;
export function generateStaticParams(){return occasions.map(item => ({occasion:item.path.slice(1)}));}
export async function generateMetadata({params}:Props){
  const item = getOccasion((await params).occasion);
  if(!item) notFound();
  return pageMetadata(item.path,item.title+' | La Sangria',item.description);
}

export default async function Occasion({params}:Props){
  const item = getOccasion((await params).occasion);
  if(!item) notFound();
  return <div className="occasion-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(serviceData(item.path,item.title,item.description))}}/>
    <header className="occasion-header wrap"><a href="/"><img src={brand.logo} alt="La Sangria, accueil" width={134} height={59}/></a><a className="under" href="/">Retour à l’accueil</a></header>
    <main>
      <section className="occasion-hero">
        <div className="occasion-copy">
          <p className="kicker">La Sangria Cocktail Studio · Tunisie</p>
          <h1>{item.title}</h1>
          <p>{item.intro}</p>
          <a className="btn brand-button" href="/reservation">Vérifier ma date</a>
        </div>
        <figure><img src={item.image.path} alt={item.imageAlt} width={item.image.width} height={item.image.height} fetchPriority="high"/></figure>
      </section>
      <section className="occasion-details wrap">
        <div><h2>{item.details}</h2><p>{item.body}</p></div>
        <div><ul>{item.checklist.map(line=><li key={line}>{line}</li>)}</ul></div>
      </section>
      {'questions' in item && <section className="occasion-questions wrap" aria-label="Questions sur le bar mobile pour mariage">
        {item.questions.map(([question,answer]) => <div key={question}><h2>{question}</h2><p>{answer}</p></div>)}
      </section>}
      <section className="occasion-book">
        <div className="wrap"><h2>{'booking' in item ? item.booking.title : 'Demander une disponibilité'}</h2><p>{item.form}</p><a className="btn brand-button" href="/reservation">{'booking' in item ? item.booking.action : 'Ouvrir le formulaire'}</a><a className="under" href={brand.whatsapp}>Écrire sur WhatsApp</a></div>
      </section>
    </main>
    <footer className="occasion-footer wrap"><a href="/">La Sangria</a><a href="/confidentialite">Confidentialité</a></footer>
  </div>;
}
