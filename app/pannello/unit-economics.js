const eur=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4});
const pct=new Intl.NumberFormat('it-IT',{style:'percent',maximumFractionDigits:1});
const fee={'Neutro':0,'Scritta':100,'Logo':200,'Scritta e logo':250};
const money=cents=>eur.format(cents/100);

function breakdown(order){
  const legacy=order.net==null;
  const taxable=order.net??Math.round(order.gross/1.22);
  const basis=legacy?order.gross:taxable;
  let cumulative=0,previousNet=0,previousGross=0;
  return order.lines.map((line,index)=>{
    cumulative+=line.amount;
    // Allocate rounding cents cumulatively so rows reconcile with the stored order.
    const last=index===order.lines.length-1;
    const netToHere=last?taxable:Math.round(cumulative*taxable/(basis||1));
    const grossToHere=last?order.gross:Math.round(cumulative*order.gross/(basis||1));
    const net=netToHere-previousNet,gross=grossToHere-previousGross;
    previousNet=netToHere;previousGross=grossToHere;
    const margin=net-line.supplier;
    const printing=line.printFee??fee[line.finish];
    return {line,net,gross,margin,printing:legacy?printing/1.22:printing};
  });
}

export default function UnitEconomics({orders}){
  return <div className="unit-economics"><h3>Ripartizione per pezzo</h3>
    <p>Il cliente paga il prodotto e la personalizzazione. Tolta l’IVA, il ricavo si divide tra il costo della merce Makito e il margine RAIA prima di stampa, spedizione e commissioni.</p>
    <div className="unit-scroll" tabIndex={0} aria-label="Tabella prezzi unitari"><table><thead><tr>
      {['Prodotto e lavorazione','Pezzi','Prodotto netto','Stampa netta','Cliente senza IVA','A Makito','A RAIA','IVA','Cliente con IVA'].map(h=><th key={h} scope="col">{h}</th>)}
    </tr></thead><tbody>{orders.flatMap(order=>breakdown(order).map(({line,net,gross,margin,printing},i)=>{
      const qty=line.quantity;
      return <tr key={order.code+i}><th scope="row">{line.type} {line.name}<small>{line.finish} · {order.code}</small></th><td>{qty}</td>
        <td>{money(net/qty-printing)}</td><td>{money(printing)}</td><td>{money(net/qty)}</td>
        <td>{money(line.supplier/qty)}<small>{net?pct.format(line.supplier/net):'—'} del netto</small></td>
        <td><b>{money(margin/qty)}</b><small>{net?pct.format(margin/net):'—'} del netto</small></td>
        <td>{money((gross-net)/qty)}</td><td>{money(gross/qty)}</td></tr>;
    }))}</tbody></table></div></div>;
}
