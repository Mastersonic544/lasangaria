import type {Metadata} from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/cormorant-garamond';
import './globals.css';
import './brand-button.css';
import {siteURL} from '@/lib/site';
const legalUrl=siteURL();
export const metadata:Metadata={title:'La Sangria | Bar mobile à cocktails sans alcool',description:'La Sangria se déplace sur le lieu de votre événement avec son bar à cocktails sans alcool.',...(legalUrl?{metadataBase:new URL(legalUrl)}:{})};
export default function Root({children}:{children:React.ReactNode}){return <html lang="fr-TN"><body>{children}</body></html>;}
