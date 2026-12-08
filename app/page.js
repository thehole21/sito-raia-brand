import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('/');
import Link from 'next/link';
import { ArrowUpRight, Snowflake } from 'lucide-react';
import HomeVideo from '@/components/home-video';
import ClientsMarquee from '@/components/clients-marquee';
import ValuesStrip from '@/components/values-strip';

const snowflakes = [
  [5, 3, 10, 4], [12, 2, 14, 8], [20, 4, 12, 2],
  [27, 2, 15, 11], [33, 3, 13, 6], [41, 2, 11, 3],
  [48, 3, 16, 10], [55, 2, 12, 7], [62, 4, 14, 5],
  [70, 2, 11, 8], [76, 3, 15, 4], [83, 2, 13, 9],
  [89, 3, 12, 2], [95, 4, 17, 12],
];

export default function HomePage() {
  const christmasPreview = ['preview', 'production'].includes(process.env.VERCEL_ENV);
  return (
    <>
      <section className="film-hero film-hero--v9" aria-labelledby="film-hero-title">
        <HomeVideo />
        <div className="film-hero__shade" aria-hidden="true" />
        {christmasPreview && <>
          <div className="christmas-greeting">
            <span><Snowflake size={17} strokeWidth={1.5} aria-hidden="true" /> Buone feste da RAIA</span>
            <label className="christmas-snow-control">
              <input type="checkbox" defaultChecked aria-controls="christmas-snow" /> Neve
            </label>
          </div>
          <div className="christmas-snow" id="christmas-snow" aria-hidden="true">
            {snowflakes.map(([position, size, duration, offset]) => (
              <i key={position} style={{
                '--flake-position': `${position}%`,
                '--flake-size': `${size}px`,
                '--flake-duration': `${duration}s`,
                '--flake-offset': `-${offset}s`,
              }} />
            ))}
          </div>
        </>}
        <div className="shell film-hero__content">
          <p className="film-hero__overline">SERVIZI DI STAMPA E COMUNICAZIONE</p>
          <h1 id="film-hero-title" className="film-hero__headline">
            Stampa di Qualità{' '}<span>e Soluzioni Creative</span>
          </h1>
          <div className="film-hero__bottom">
            <Link href="/progetti" className="film-hero__cta">
              <span>Esplora i progetti</span>
              <span className="film-hero__cta-icon" aria-hidden="true">
                <ArrowUpRight size={21} strokeWidth={1.7} />
              </span>
            </Link>
          </div>
        </div>
      </section>
      <section className="home-services-summary shell" aria-labelledby="home-services-title"><h2 id="home-services-title">Stampa e comunicazione</h2><p>Libri e cataloghi, stampa in grande formato, insegne, allestimenti, wrapping e gadget personalizzati. Dalla progettazione alla realizzazione.</p><Link href="/servizi">Scopri tutti i servizi RAIA <ArrowUpRight size={18} aria-hidden="true" /></Link></section>
      <ClientsMarquee />
      <ValuesStrip />

    </>
  );
}
