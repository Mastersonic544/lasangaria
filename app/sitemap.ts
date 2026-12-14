import type {MetadataRoute} from 'next';
import {productionOrigin} from '@/lib/site';
import {occasions} from '@/lib/seo';

export default function sitemap():MetadataRoute.Sitemap {
  const url = (path:string) => new URL(path,productionOrigin).toString();
  return [
    ...['/','/reservation','/confidentialite'].map(path => ({url:url(path)})),
    ...occasions.map(item => ({url:url(item.path),...('lastModified' in item ? {lastModified:item.lastModified} : {})})),
  ];
}
