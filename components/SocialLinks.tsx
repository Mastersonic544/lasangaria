import {brand} from '@/content/site';

export function SocialLinks(){
  return <div className="socials" aria-label="Réseaux sociaux">
    <a href={brand.whatsapp} target="_blank" rel="noreferrer">
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M7 23.4 5.5 28l5-1.4a11.6 11.6 0 1 0-3.5-3.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M12 10c-.6-.3-1.7.4-1.8 1.7-.3 3.8 4.3 8.4 8.1 9.5 1.2.3 2.6-.1 3.1-1.1.3-.7.2-1-.5-1.3l-2.3-1.2c-.4-.2-.7 0-1.3.8-.2.3-.5.3-.9.1a9.8 9.8 0 0 1-4.1-4.2c-.2-.4-.2-.6 0-.9.5-.6.8-.9.6-1.4l-.9-2Z" fill="currentColor"/>
      </svg>
      <span><strong>WhatsApp</strong><small>{brand.displayPhone}</small></span>
    </a>
    <a href={brand.instagram} target="_blank" rel="noreferrer">
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="5.6" y="5.6" width="20.8" height="20.8" rx="5.6" stroke="currentColor" strokeWidth="1.6"/>
        <circle cx="16" cy="16" r="4.8" stroke="currentColor" strokeWidth="1.6"/>
        <circle cx="22.2" cy="9.9" r="1.25" fill="currentColor"/>
      </svg>
      <span><strong>Instagram</strong><small>@lasangriaa.tn</small></span>
    </a>
  </div>;
}
