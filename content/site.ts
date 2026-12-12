export const brand = {
  logo: '/brand/logo.webp',
  logoOnDark: '/brand/logo-white.png',
  phone: '+21644380201',
  displayPhone: '+216 44 380 201',
  instagram: 'https://www.instagram.com/lasangriaa.tn',
  whatsapp: 'https://wa.me/21644380201',
  availability: 'Sur réservation. Contactez-nous pour vérifier votre date.',
  events: ['Mariages', 'Anniversaires', 'Fêtes privées', 'Événements d’entreprise'],
};

export type Drink = { id: string; name: string; ingredients?: string; color: string };

// Descriptive names until the business provides its menu and recipes.
export const drinks: Drink[] = [
  { id: 'gold', name: 'Cocktail doré', color: '#eddbac' },
  { id: 'ivory', name: 'Cocktail aux pétales', color: '#e8e2d6' },
  { id: 'red', name: 'Cocktail rubis', color: '#e3c4c9' },
  { id: 'turquoise', name: 'Cocktail turquoise', color: '#cce0d8' },
  { id: 'floral', name: 'Cocktail floral', color: '#ece1c5' },
];

export const partners: { name: string; logo: string }[] = [];
export const testimonials: { quote: string; attribution: string }[] = [];

export const faq = [
  ['Comment fonctionne le bar mobile ?', 'Nous apportons le matériel, installons le bar sur place, puis préparons et servons les cocktails pendant votre événement.'],
  ['Quels événements prenez-vous en charge ?', 'Nous intervenons pour les mariages, les anniversaires, les fêtes privées et les événements d’entreprise.'],
  ['Vos cocktails contiennent-ils de l’alcool ?', 'Tous nos cocktails sont sans alcool.'],
  ['Comment faire une demande ?', 'Indiquez la date, les horaires et le lieu de votre événement dans le formulaire. Nous vous recontacterons.'],
  ['Quand ma réservation est-elle confirmée ?', 'Votre demande reste en attente jusqu’à ce que notre équipe confirme la date et les modalités avec vous.'],
  ['Comment vérifier une date ?', 'Appelez-nous ou écrivez-nous sur WhatsApp avec la date souhaitée.'],
];
