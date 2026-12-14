import type {Metadata} from 'next';
import {brand} from '@/content/site';
import {productionOrigin} from '@/lib/site';

export const occasions = [
  {
    path:'/mariages', label:'Mariages', footerLabel:'Bar mobile pour mariages',
    title:'Bar à cocktails sans alcool pour mariage en Tunisie',
    description:'Un bar mobile et des mocktails préparés sur place pour votre mariage en Tunisie. Demandez un devis à La Sangria.',
    lastModified:'2026-12-14',
    booking:{title:'Demander un devis pour votre mariage',action:'Demander un devis mariage'},
    questions:[
      ['Que comprend le bar mobile pour votre mariage ?', 'L’équipe apporte et installe le bar sur le lieu de réception. Elle prépare et sert les cocktails sans alcool pendant le créneau convenu. Pour valider l’installation, indiquez-nous les conditions d’accès de la salle ou du lieu.'],
      ['Que faut-il préciser pour obtenir un devis ?', 'Indiquez la date, la ville, le nom du lieu si vous le connaissez, le nombre approximatif d’invités et les horaires souhaités. Ces informations nous servent à confirmer le déplacement, la disponibilité et le tarif.'],
      ['Peut-on prévoir le bar seulement pour l’accueil ?', 'Précisez le moment où vous souhaitez le bar, par exemple à l’arrivée des invités, au vin d’honneur ou pendant la réception. L’équipe vous confirme le créneau possible avant tout engagement.'],
    ],
    image:{"path": "/media/images/whatsapp-image-2026-12-11-at-8-50-56-pm-11-a6a453ede1ed-960.webp", "width": 960, "height": 1280, "bytes": 68192},
    imageAlt:"Vue du dessus d’un cocktail mousseux parsemé de pétales pourpres",
    intro:'Un bar à cocktails sans alcool sur le lieu de votre mariage. Notre équipe installe le bar, prépare les boissons et assure le service pendant le créneau convenu.',
    details:'Du verre d’accueil à la réception',
    body:'Précisez le moment où vous souhaitez ouvrir le bar, par exemple à l’arrivée de vos invités ou pendant la réception. Indiquez la ville et le lieu pour que nous puissions confirmer le déplacement.',
    checklist:['La date et le lieu de réception','Le nombre d’invités prévu','Le début et la fin du service souhaité'],
    form:'Sélectionnez « Mariage » dans le formulaire. Notre équipe vous recontactera pour confirmer la disponibilité et le tarif.',
  },
  {
    path:'/anniversaires', label:'Anniversaires', footerLabel:'Bar mobile pour anniversaires',
    title:'Bar mobile pour anniversaire en Tunisie',
    description:'La Sangria prépare et sert des cocktails sans alcool pour vos anniversaires et fêtes privées en Tunisie. Demandez une disponibilité.',
    image:{"path": "/media/images/whatsapp-image-2026-12-11-at-8-50-56-pm-4-f8a8862fa78f-960.webp", "width": 960, "height": 1280, "bytes": 37836},
    imageAlt:"Cocktail pâle garni de fruits rouges et de fleurs",
    intro:'Offrez à vos invités autre chose que les boissons habituelles. La Sangria apporte un bar mobile et prépare les cocktails sans alcool sur place.',
    details:'Le service au rythme de la fête',
    body:'Que vous receviez à domicile ou dans une salle, indiquez à quel moment vous voulez le service. Pour une fête surprise, précisez aussi l’horaire auquel le bar peut être installé.',
    checklist:['Le lieu et les horaires de votre fête','Le nombre approximatif de personnes','Les contraintes d’accès ou d’installation'],
    form:'Sélectionnez « Anniversaire » dans le formulaire. Indiquez les détails de la fête dans le champ prévu à cet effet.',
  },
  {
    path:'/clubs-universitaires', label:'Clubs universitaires', footerLabel:'Bar mobile pour clubs universitaires',
    title:'Bar à mocktails pour événements de clubs universitaires',
    description:'Un bar mobile sans alcool pour les événements associatifs et universitaires en Tunisie. Envoyez la date, le campus et le nombre de participants.',
    image:{"path": "/media/images/whatsapp-image-2026-12-11-at-8-50-56-pm-7-1840ee863fd8-1214.webp", "width": 1214, "height": 1280, "bytes": 110228},
    imageAlt:"Deux cocktails rouges garnis de baies et de feuilles vertes",
    intro:'Vous organisez une journée de club, une rencontre étudiante ou une soirée sur le campus ? La Sangria installe un bar mobile et sert des cocktails sans alcool.',
    details:'À préparer avec votre équipe organisatrice',
    body:'Pour que le bar s’intègre au programme, indiquez le créneau de service, l’affluence attendue et les conditions d’accès. Si votre université exige une autorisation pour recevoir un prestataire, vérifiez-la auprès de votre administration.',
    checklist:['Le nom du club, l’université et la ville','Le créneau et le nombre de participants','Le contact de l’équipe organisatrice'],
    form:'Sélectionnez « Autre » et précisez « Événement universitaire ». Indiquez dans votre demande les contraintes de lieu et de budget, si vous les connaissez.',
  }
] as const;

export const publicRobots = {
  index:true,
  follow:true,
  'max-image-preview':'large',
} as const;

const socialImage = {
  url:new URL('/social/la-sangria-evenements.jpg',productionOrigin),
  width:1200,
  height:630,
  type:'image/jpeg',
  alt:'Trois cocktails sans alcool devant le bar mobile La Sangria lors d’une fête en plein air.',
};

export function pageMetadata(path:string,title:string,description:string): Metadata {
  const url=new URL(path,productionOrigin);
  return {
    title,description,alternates:{canonical:url},robots:publicRobots,
    openGraph:{type:'website',siteName:'La Sangria Cocktail Studio',locale:'fr_TN',url,title,description,images:[socialImage]},
    twitter:{card:'summary_large_image',title,description,images:[{url:new URL('/social/la-sangria-evenements-x.jpg',productionOrigin),alt:socialImage.alt}]},
  };
}

export function serviceData(path='/',name='Bar mobile à cocktails sans alcool pour événements',description?:string) {
  return {'@context':'https://schema.org','@type':'Service',name,serviceType:name,description,url:new URL(path,productionOrigin).toString(),
    areaServed:{'@type':'Country',name:'Tunisie'},provider:{'@type':'Organization','@id':productionOrigin+'/#organization',name:'La Sangria Cocktail Studio',
      url:productionOrigin+'/',logo:productionOrigin+brand.logo,telephone:brand.phone,sameAs:[brand.instagram]}};
}

export function safeJsonLd(value:object) {
  return JSON.stringify(value).replaceAll('<','\\u003c');
}
