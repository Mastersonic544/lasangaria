import type {MetadataRoute} from 'next';
import {productionOrigin} from '@/lib/site';
import {occasions} from '@/lib/seo';

export default function sitemap():MetadataRoute.Sitemap {
  return ['/','/reservation','/confidentialite',...occasions.map(item => item.path)]
    .map(path => ({url:new URL(path,productionOrigin).toString()}));
}
