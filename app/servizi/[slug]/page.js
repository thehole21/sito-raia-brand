import ChristmasCard from '@/components/christmas-card';
import { ArrowUpRight, Plus, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SERVICES } from '@/lib/content';
import { SERVICE_ROUTES } from '@/lib/service-routes';
import { PROJECTS } from '@/lib/projects';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import '../service-detail.css';
export const dynamicParams = false;
export function generateStaticParams(){return SERVICE_ROUTES.map(({slug})=>({slug}));}
export async function generateMetadata({params}){const {slug}=await params;if(!SERVICE_ROUTES.some(s=>s.slug===slug))return {};return pageMetadata('/servizi/'+slug);}
export default async function ServicePage({params}){
 const {slug}=await params;const route=SERVICE_ROUTES.find(s=>s.slug===slug);if(!route)notFound();
 const index=SERVICE_ROUTES.indexOf(route);const service=SERVICES.find(s=>s.id===route.id);
 const photos=['stampa','grande-formato','allestimenti','wrapping','gadget'];
 const categories=['Stampa','Allestimenti','Allestimenti','Vetrofanie','Gadget'];
 const related=PROJECTS.filter(p=>p.category===categories[index]).slice(0,3);
 const breadcrumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{name:'Home',item:SITE_URL+'/'},{name:'Servizi',item:SITE_URL+'/servizi'},{name:route.title,item:SITE_URL+'/servizi/'+slug}].map((p,i)=>({'@type':'ListItem',position:i+1,...p}))};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbs).replace(/</g,'\u003c')}}/>
 <section className="page-opening service-detail-opening shell"><ChristmasCard design="gifts"/><div className="page-opening__eyebrow"><Link className="service-detail__back" href="/servizi"><ArrowLeft size={13} aria-hidden="true"/> TUTTI I SERVIZI</Link></div><div className="page-opening__grid"><h1>{route.title}</h1><p>{service.description}</p></div></section>
 <article className="shell service-detail"><div className="service-detail__grid"><figure className="service-detail__visual"><Image src={'/images/servizi/'+photos[index]+'-sede-v4.webp'} alt={service.title+' nel laboratorio RAIA'} width={1280} height={720} sizes="(max-width: 760px) 100vw, 50vw"/><figcaption>{service.title}<span>RAIA · Pensa. Crea. Stampa.</span></figcaption></figure><div className="service-detail__overview"><h2>{service.detail}</h2><p>{service.short}</p><div className="service-detail__facts">{service.facts.map(f=><section key={f.title}><h3>{f.title}</h3><p>{f.text}</p></section>)}</div></div></div>
 <section className="service-detail__brief"><div><span className="service-detail__label">DALL’IDEA ALLA REALIZZAZIONE</span><h2>Prepariamo il tuo progetto<span>.</span></h2><p>Per valutare supporti, lavorazioni e preventivo, indicaci quantità, dimensioni, destinazione d’uso e scadenza desiderata. Puoi allegare un file o condividere un link ai materiali. La fattibilità e i tempi vengono definiti dopo la verifica della richiesta.</p></div><Link className="service-action" href={'/preventivo?servizio='+service.id}>Richiedi un preventivo <ArrowUpRight size={17} aria-hidden="true"/></Link></section>
 <section className="service-detail__faq"><header><span className="service-detail__label">PRIMA DI INIZIARE</span><h2>Domande utili<span>.</span></h2><p>Qualche indicazione per partire con le idee chiare.</p></header><div><details><summary>Quali informazioni servono per un preventivo?<Plus size={17} aria-hidden="true"/></summary><p>Descrivi il risultato che cerchi, le dimensioni, la quantità e dove sarà utilizzato. Se hai già una grafica o fotografie del supporto, condividile nella richiesta.</p></details><details><summary>Posso inviare file di riferimento?<Plus size={17} aria-hidden="true"/></summary><p>Sì. Il modulo accetta un allegato fino a 8 MB o un link esterno ai materiali. I file caricati sul sito sono disponibili a RAIA tramite un link riservato per 7 giorni.</p></details><details><summary>Come vengono stabiliti materiali e tempi?<Plus size={17} aria-hidden="true"/></summary><p>Dipendono dal supporto, dalle lavorazioni e dalle quantità. Indica la scadenza desiderata: RAIA valuterà la richiesta prima di confermare la proposta.</p></details></div></section>
 <section className="service-detail__projects"><span className="service-detail__label">DENTRO IL LAVORO</span><div className="service-detail__section-head"><h2>Alcuni lavori realizzati<span>.</span></h2><Link href="/progetti">Tutti i progetti <ArrowUpRight size={16} aria-hidden="true"/></Link></div><div className="service-detail__related">{related.map(p=><Link href="/progetti" key={p.id}><Image src={p.image} alt={p.alt} width={480} height={320} sizes="(max-width:760px) 90vw, 30vw"/><div className="service-detail__project-title"><strong>{p.title}</strong><ArrowUpRight size={17} aria-hidden="true"/></div><span>{p.client}</span></Link>)}</div></section>
 <nav className="service-detail__others" aria-label="Altri servizi"><span className="service-detail__label">ESPLORA GLI ALTRI SERVIZI</span><div>{SERVICE_ROUTES.filter(s=>s.id!==service.id).map(s=><Link key={s.slug} href={'/servizi/'+s.slug}>{s.title}<ArrowUpRight size={16} aria-hidden="true"/></Link>)}</div></nav>
 </article></>;
}
