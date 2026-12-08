import ChristmasCard from '@/components/christmas-card';
import SeoBreadcrumbs from '@/components/seo-breadcrumbs';
import { pageMetadata } from '@/lib/seo';
import About from '@/components/about';
export const metadata = pageMetadata('/chi-siamo');
export default function AboutPage() {
  return (
    <>
      <SeoBreadcrumbs route="/chi-siamo"/><section className="page-opening shell"><ChristmasCard design="tree"/>
        <div className="page-opening__eyebrow"><span className="little-dot" /> CHI SIAMO</div>
        <div className="page-opening__grid"><h1>Esperienza<br /><em>in evoluzione.</em></h1><p>Da tre generazioni lavoriamo nella stampa e nella comunicazione, evolvendo tecniche, materiali e possibilità.</p></div>
      </section>
      <About />
    </>
  );
}
