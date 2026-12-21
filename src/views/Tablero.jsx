/* Tablero de Datos de Creva: se muestra dentro de Calcu, a pantalla completa, con sus datos en vivo */
export const TABLERO_URL = 'https://lambent-brigadeiros-a9a14f.netlify.app/';
import Radio from '../components/Radio.jsx';
const BASE = location.origin + location.pathname;
const completa = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.().catch(() => {}); };
export default function Tablero({ solo }) {
  return <div className={'tablero' + (solo ? ' solo' : '')}>
    <iframe src={TABLERO_URL} title="CREVA · Tablero de datos" allow="fullscreen" />
    {solo
      ? <><div className="tctl"><button type="button" className="tfull" aria-label="Pantalla completa" title="Pantalla completa" onClick={completa}><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button><Radio /></div>
        <a className="tvolver" href={BASE + '#inicio'} title="Volver a Calcu"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>Calcu</a></>
      : <a className="tabext" href={BASE + '?solo=1#tablero'} target="_blank" rel="noopener">Abrir en una pestaña nueva ↗</a>}
  </div>;
}
