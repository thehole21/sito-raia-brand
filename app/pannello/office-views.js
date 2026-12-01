'use client';
import {useState} from 'react';
import {ClipboardList,ChartColumn,SlidersHorizontal} from 'lucide-react';
import CatalogManager from './catalog-manager';
const views=[['orders','Ordini',ClipboardList],['stats','Statistiche',ChartColumn],['catalog','Catalogo e prezzi',SlidersHorizontal]];
export default function OfficeViews({initialStats,user,statistics,children}){
 const [view,setView]=useState(initialStats?'stats':'orders'),[opened,setOpened]=useState(false);
 return <main className="office-shell ops backoffice"><aside className="mgr-rail"><small>RAIA / GESTIONALE</small><nav>{views.map(([key,label,Icon])=><button key={key} aria-pressed={view===key} onClick={()=>{setView(key);if(key==='catalog')setOpened(true);}}><Icon size={18}/>{label}</button>)}</nav><form method="post" action="/pannello/api">{user} <button name="action" value="logout">Esci</button></form></aside>
 <section className="mgr-workspace"><h1>{views.find(v=>v[0]===view)[1]}<em>.</em></h1><div id="office-orders" hidden={view!=='orders'}>{children}</div><div id="office-stats" hidden={view!=='stats'}>{statistics}</div><div hidden={view!=='catalog'}>{opened&&<CatalogManager/>}</div></section></main>;
}
