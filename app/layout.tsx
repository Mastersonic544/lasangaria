import type {Metadata} from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/cormorant-garamond';
import './globals.css';
const legalUrl=process.env.PUBLIC_SITE_URL;
export const metadata:Metadata={title:'La Sangria | Bar mobile à cocktails sans alcool',description:'La Sangria se déplace sur le lieu de votre événement avec son bar à cocktails sans alcool.',...(legalUrl?{metadataBase:new URL(legalUrl)}:{})};
export default function Root({children}:{children:React.ReactNode}){return <html lang="fr-TN"><body>{children}</body></html>;}
