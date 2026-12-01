import {settings} from '@/lib/catalog-policy';
import starter from '@/lib/catalog-start.json';
import { notFound } from 'next/navigation';
import CatalogDemo from '@/components/catalog-demo';
import { makitoDemoEnabled } from '@/lib/makito-demo';
import './catalogo.css';
export const dynamic = 'force-dynamic';
export const metadata = {title:'Catalogo aziendale — Demo RAIA',robots:{index:false,follow:false}};
export default async function CatalogPage(){
 if(!makitoDemoEnabled()) notFound();
 const policy=await settings();
 const initial=starter.items.filter(p=>!policy.hiddenIds.includes(String(p.id))&&!policy.hiddenGroups.includes(p.category));
 return <CatalogDemo initialItems={initial}/>;
}
