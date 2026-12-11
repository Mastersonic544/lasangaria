import {emulator} from '@/lib/config';
export const metadata={title:'Confidentialité | La Sangria'};
export default function Privacy(){return <main className="standalone legal"><a className="under" href="/">← Retour à La Sangria</a><p className="kicker">Vos données</p><h1>Confidentialité</h1>
 {emulator()&&<p className="notice">Aperçu local. Utilisez uniquement des coordonnées fictives.</p>}
 <h2>Demande de réservation</h2><p>La Sangria utilise les coordonnées et les détails de l’événement que vous indiquez pour traiter la demande et vous recontacter. Ce formulaire ne prend aucun paiement et ne vous inscrit pas à une liste marketing.</p>
 <h2>Accès et hébergement</h2><p>L’accès aux demandes est limité à la gestion de La Sangria. L’application est prévue pour Vercel et Firebase. La vérification anti-abus en ligne est fournie par Cloudflare Turnstile.</p>
 <h2>Vos questions</h2><p>Pour accéder aux informations d’une demande, les corriger ou demander leur suppression, contactez La Sangria au <a href="tel:+21644380201">+216 44 380 201</a>.</p>
 <p className="notice">Les demandes en ligne ne doivent être ouvertes qu’après validation des modalités de conservation et d’hébergement par La Sangria.</p></main>;}
