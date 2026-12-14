import type {NextConfig} from 'next';
const config:NextConfig={poweredByHeader:false,async redirects(){return [{source:'/llm.txt',destination:'/llms.txt',permanent:true}];},async headers(){return [
 {source:'/:path*',headers:[
 {key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self' 'unsafe-inline' "+(process.env.NODE_ENV==='development'?"'unsafe-eval' ":"")+"https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"},
 {key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'DENY'},...(process.env.VERCEL?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[])]},
 ...['/','/reservation','/confidentialite','/mariages','/anniversaires','/clubs-universitaires'].map(source => ({source,headers:[{key:'X-Robots-Tag',value:'index, follow, max-image-preview:large'}]})),
 {source:'/admin/:path*',headers:[{key:'Cache-Control',value:'private, no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]}
 ];}};
export default config;
