export default function ChristmasCard({design}) {
  if (!['production','preview'].includes(process.env.VERCEL_ENV)) return null;
  return <details className="paper-surprise" data-design={design}>
    <summary aria-label="Apri o richiudi il biglietto di Natale">
      <span className="paper-stage" aria-hidden="true">
        <span className="paper-inside"><i/><i/><i/></span>
        <span className="paper-cover"><b>R</b></span>
      </span>
      <span className="paper-open-label">Apri il biglietto</span>
      <span className="paper-close-label">Richiudi</span>
    </summary>
  </details>;
}