'use client';
export default function ErrorScreen({reset}:{reset:()=>void}){return <main className="standalone"><h1>Un imprévu.</h1><p>Cette page est momentanément indisponible.</p><button className="btn" onClick={reset}>Réessayer</button> <a href="tel:+21644380201">Nous appeler</a></main>;}
