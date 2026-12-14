import type {Metadata} from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/cormorant-garamond';
import './globals.css';
import './brand-button.css';
import {siteURL} from '@/lib/site';
const legalUrl=siteURL();
export const metadata:Metadata={title:'La Sangria | Bar mobile à cocktails sans alcool',description:'La Sangria se déplace sur le lieu de votre événement avec son bar à cocktails sans alcool.',icons:{icon:[{url:'/favicon.ico',sizes:'16x16 32x32 48x48'},{url:'/brand/favicon-96.png',sizes:'96x96',type:'image/png'}],apple:{url:'/apple-touch-icon.png',sizes:'180x180',type:'image/png'}},...(legalUrl?{metadataBase:new URL(legalUrl)}:{})};
export default function Root({children}:{children:React.ReactNode}){return <html lang="fr-TN"><body>{children}</body></html>;}
