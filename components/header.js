'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import SocialLinks from '@/components/social-links';
import WinterSnow from './winter-snow';
import BrandLogo from '@/components/brand-logo';
import { NAV } from '@/lib/content';

export default function Header({ showCatalog = false, christmasPreview = false }) {
  const navigation = showCatalog ? [...NAV.slice(0, -1), { label: "Servizi web", href: "/servizi-web" }, { label: "Catalogo demo", href: "/catalogo" }, NAV[NAV.length - 1]] : NAV;
  const pathname = usePathname();
  const festive = christmasPreview && (NAV.some(({ href }) => href === pathname) ||
    ['/preventivo', '/privacy', '/cookie-policy'].includes(pathname) || pathname.startsWith('/servizi/'));
  const [wave,setWave]=useState(0);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const sectionPath = pathname === '/preventivo' ? '/contatti' : pathname.startsWith('/servizi/') ? '/servizi' : pathname;
  const sectionIndex = navigation.findIndex(({ href }) => href === sectionPath);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('nav-open', open);
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    const onDesktop = () => { if (window.innerWidth >= 960) setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onDesktop);
    return () => {
      document.body.classList.remove('nav-open');
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onDesktop);
    };
  }, [open]);

  return (
    <>
      <header className={`site-header ${showCatalog ? 'site-header--preview' : ''} ${scrolled ? 'site-header--scrolled' : ''} ${open ? 'site-header--open' : ''}`}
        style={{ '--section-step': Math.max(0, sectionIndex), '--section-count': navigation.length }}
        data-christmas-preview={festive || undefined}
        data-section-active={sectionIndex >= 0}>
        <div className="shell site-header__inner">
          <BrandLogo onClick={() => setOpen(false)} />

          <nav className="header-links" aria-label="Navigazione principale">
            {navigation.map(({ label, href }) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={pathname === href ? 'is-active' : ''}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link className="header-quote" href="/preventivo" aria-label="Richiedi preventivo">
              <span className="header-quote__text">Richiedi preventivo</span>
              <span className="header-quote__icon"><ArrowUpRight size={18} strokeWidth={1.8} aria-hidden="true" /></span>
            </Link>
            {showCatalog && <Link href="/pannello" className="demo-office-link">Pannello</Link>}
            <button
              className="header-menu" type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Chiudi il menu di navigazione' : 'Apri il menu di navigazione'}
              aria-expanded={open} aria-controls="mobile-navigation"
            >
              {open ? <X size={20} strokeWidth={1.7} aria-hidden="true" /> : <Menu size={20} strokeWidth={1.7} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {festive && <button key={pathname} type="button" className="winter-visitor" aria-label="Fai lanciare la neve al pupazzo" onClick={()=>setWave(n=>n+1)}>
          <svg viewBox="0 0 52 60" fill="none" aria-hidden="true"><path d="M25 0v12" stroke="#ad8b59"/><g stroke="#c5b99e" fill="#fffaf0"><ellipse cx="25" cy="43" rx="14" ry="13"/><circle cx="25" cy="25" r="10"/></g><path d="M14 20l22-2-2-3-3 1-2-8-11 2 1 8zM17 32q8 4 16-1l1 4-5 2 4 8-5 2-4-10-8-2z" fill="#793549"/><g fill="#382f31"><circle cx="23" cy="24" r="1.2"/><circle cx="29" cy="23" r="1.2"/><circle cx="24" cy="42" r="1.2"/><circle cx="24" cy="48" r="1.2"/></g><path d="m26 26 7 1-7 2" fill="#b9864b"/><g stroke="#745c48" strokeWidth="1.8" strokeLinecap="round"><path d="m13 40-7-5-3 1"/><path key={wave} className={'arm '+(wave?'wave':'')} d="m35 36 8-7 2-6m-2 6 6-1"/></g></svg>
          {wave > 0 && <span className="snow-volley" key={wave} aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{"--dx":(-95+i*15)+"px","--dy":(38+Math.abs(4-i)*12)+"px","--delay":(i%3)*45+"ms"}}/>)}</span>}
        </button>}
      </header>
      {festive && <WinterSnow />}

      <div className={`mobile-nav-backdrop ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <nav
        id="mobile-navigation"
        className={`mobile-nav-panel ${open ? 'is-open' : ''}`}
        aria-label="Navigazione mobile"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="mobile-nav-panel__heading"><strong>Navigazione</strong><span>RAIA / MENU</span></div>
        <div className="mobile-nav-panel__links">
          {navigation.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>
              <span>{label}</span><ArrowUpRight size={17} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          ))}
        </div>
        <Link href="/preventivo" className="mobile-nav-panel__cta" onClick={() => setOpen(false)}>
          Richiedi un preventivo <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" />
        </Link>
        {showCatalog && <Link href="/pannello" className="mobile-nav-panel__cta" onClick={()=>setOpen(false)}>Pannello ordini <ArrowUpRight size={17}/></Link>}
        <div className="mobile-nav-panel__bottom"><span>SEGUICI</span><SocialLinks label="RAIA sui social dal menu mobile" /></div>
      </nav>
    </>
  );
}