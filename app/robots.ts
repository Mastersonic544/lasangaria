import type {MetadataRoute} from 'next';
import {siteURL} from '@/lib/site';
export default function robots():MetadataRoute.Robots{const site=siteURL();return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api']},...(site?{sitemap:new URL('/sitemap.xml',site).toString()}:{})};}
