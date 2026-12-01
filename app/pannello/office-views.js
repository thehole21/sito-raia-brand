'use client';
import {useState} from 'react';
import {ClipboardList,ChartColumn,SlidersHorizontal,LogOut} from 'lucide-react';
import CatalogManager from './catalog-manager';
const views=[['orders','Ordini',ClipboardList],['stats','Statistiche',ChartColumn],['catalog','Catalogo e prezzi',SlidersHorizontal]];
export default function OfficeViews({initialStats,user,statistics,children}){
 const [view,setView]=useState(initialStats?'stats':'orders'),[opened,setOpened]=useState(false);
 return <main className="office-shell ops backoffice">
 <header className="office-top"><strong>RAIA <span>/ Gestionale</span></strong><form method="post" action="/pannello/api"><span>{user}</span><button aria-label="Esci dal pannello" name="action" value="logout"><LogOut size={16}/></button></form></header>
 <nav className="office-switch" aria-label="Sezioni del gestionale">{views.map(([key,label,Icon])=><button key={key} aria-pressed={view===key} onClick={()=>{setView(key);if(key==='catalog')setOpened(true);}}><Icon size={17}/>{label}</button>)}</nav>
 <section className="mgr-workspace"><h1>{views.find(v=>v[0]===view)[1]}</h1><div hidden={view!=='orders'}>{children}</div><div hidden={view!=='stats'}>{statistics}</div><div hidden={view!=='catalog'}>{opened&&<CatalogManager/>}</div></section></main>;
}