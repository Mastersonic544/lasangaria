import {Login} from '@/components/Admin';
import {session} from '@/lib/server';
import {redirect} from 'next/navigation';
export default async function LoginPage(){if(await session().catch(()=>null))redirect('/admin');return <Login/>;}
