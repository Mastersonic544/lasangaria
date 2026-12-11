import {Admin} from '@/components/Admin';
import {session} from '@/lib/server';
import {redirect,notFound} from 'next/navigation';
export default async function AdminPage({params}:{params:Promise<{view?:string[]}>}){if(!await session().catch(()=>null))redirect('/admin/login');const parts=(await params).view??[],view=parts[0]??'overview';if(parts.length>1||!['overview','reservations','planning','calendrier','historique','parametres'].includes(view))notFound();return <Admin view={view}/>;}
