import {pageMetadata} from '@/lib/seo';
import {BookingForm} from '@/components/Booking';
import {liveReady} from '@/lib/config';
export const metadata = pageMetadata('/reservation', 'Réserver un bar mobile | La Sangria', 'Demandez la disponibilité de La Sangria pour votre événement : indiquez la date, les horaires et le lieu. Notre équipe vous recontactera pour confirmer.');
export default function Reservation(){return <main className="standalone"><a className="under" href="/">Retour à La Sangria</a><h1 className="visually-hidden">Demande de réservation La Sangria</h1><BookingForm enabled={liveReady()}/></main>;}
