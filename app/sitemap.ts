import type {MetadataRoute} from 'next';
import {siteURL} from '@/lib/site';
export default function sitemap():MetadataRoute.Sitemap{const site=siteURL();return site?['/','/reservation','/confidentialite'].map(p=>({url:new URL(p,site).toString()})):[];}
