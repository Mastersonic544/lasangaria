import type {MetadataRoute} from 'next';
export default function sitemap():MetadataRoute.Sitemap{return process.env.PUBLIC_SITE_URL?['/','/reservation','/confidentialite'].map(p=>({url:new URL(p,process.env.PUBLIC_SITE_URL).toString()})):[];}
