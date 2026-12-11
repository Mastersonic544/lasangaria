import {BookingForm} from '@/components/Booking';
import {liveReady} from '@/lib/config';
export default function Reservation(){return <main className="standalone"><a className="under" href="/">← Retour à La Sangria</a><BookingForm enabled={liveReady()}/></main>;}
