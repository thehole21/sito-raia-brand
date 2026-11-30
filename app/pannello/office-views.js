'use client';
import {useState} from 'react';

export default function OfficeViews({initialStats, user, statistics, children}){
  const [stats,setStats]=useState(initialStats);
  return <main className="office-shell ops">
    <header><div><small>RAIA / UFFICIO DEMO</small><h1>{stats?'Statistiche':'Ordini'}<em>.</em></h1></div>
      <form method="post" action="/pannello/api"><span>{user}</span> <button name="action" value="logout">Esci</button></form>
    </header>
    <div className="ops-tabs" role="group" aria-label="Viste del pannello">
      <button type="button" aria-controls="office-orders" aria-pressed={!stats} onClick={()=>setStats(false)}>Gestione ordini</button>
      <button type="button" aria-controls="office-stats" aria-pressed={stats} onClick={()=>setStats(true)}>Statistiche</button>
    </div>
    <div id="office-orders" hidden={stats}>{children}</div>
    <div id="office-stats" hidden={!stats}>{statistics}</div>
  </main>;
}
