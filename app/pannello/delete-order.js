'use client';
import {Trash2} from 'lucide-react';

export default function DeleteOrder({code}){
  return <form className="order-trash" method="post" action="/pannello/api" onSubmit={event=>{
    if(!window.confirm(`Eliminare definitivamente l’ordine ${code}, la grafica e il relativo tracking?`)) event.preventDefault();
  }}>
    <input type="hidden" name="code" value={code}/>
    <input type="hidden" name="confirm" value="yes"/>
    <button type="submit" name="action" value="delete" title={'Elimina ordine '+code} aria-label={'Elimina ordine '+code}><Trash2 size={17}/></button>
  </form>;
}