import { useEffect, useRef, useState } from 'react';
import { useCalcu, S, R, PUB, cambia, reinicia } from './lib/store.js';
import { actualiza, CADA } from './lib/mercado.js';
import { MENU, NAV } from './menu.js';
import Inicio from './views/Inicio.jsx';
import Cauciones from './views/Cauciones.jsx';
import Letras from './views/Letras.jsx';
import Dolar from './views/Dolar.jsx';
import Fci from './views/Fci.jsx';
import Instrumento from './views/Instrumento.jsx';
import Cartera from './views/Cartera.jsx';
import Fuentes from './views/Fuentes.jsx';
import Tablero from './views/Tablero.jsx';
import Radio from './components/Radio.jsx';

const VISTAS = { inicio: Inicio, cauciones: Cauciones, letras: Letras, dolar: Dolar, fci: Fci, on: () => <Instrumento g="on" />, bonos: () => <Instrumento g="bono" />, cartera: Cartera, fuentes: Fuentes, tablero: Tablero };
/* Secciones que ahora viven dentro de otra: el enlace viejo abre la sección y baja hasta ese apartado */
const ALIAS = { precios: 'fuentes', comparativa: 'cauciones', conversion: 'letras' };
const SOLO = new URLSearchParams(location.search).has('solo');
const ruta = () => { const r = location.hash.slice(1), v = ALIAS[r] || r; return Object.hasOwn(VISTAS, v) ? v : 'inicio'; };
/* Ícono de tuerca */
const pts = []; for (let i = 0; i < 8; i++) for (const [da, rr] of [[-.2, 7], [-.13, 10], [.13, 10], [.2, 7]]) { const t = i * Math.PI / 4 + da; pts.push((12 + rr * Math.sin(t)).toFixed(2) + ' ' + (12 - rr * Math.cos(t)).toFixed(2)); }
const TUERCA = 'M' + pts.join('L') + 'ZM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z';

function Config({ dlg }) {
  const [seg, setSeg] = useState(0);
  return <dialog ref={dlg} aria-labelledby="dt" onClose={() => setSeg(0)}><form method="dialog"><h2 id="dt">Configuración</h2>
    <fieldset><legend>Modo</legend>{[['claro', 'Claro'], ['sepia', 'Sepia'], ['oscuro', 'Oscuro']].map(([v, n]) => <label key={v}><input type="radio" name="tema" value={v} checked={S.tema == v} onChange={() => cambia(() => S.tema = v)} />{n}</label>)}</fieldset>
    <fieldset><legend>Tamaño de letra</legend>{[['0', 'Normal'], ['1', 'Grande'], ['2', 'Muy grande']].map(([v, n]) => <label key={v}><input type="radio" name="letra" value={v} checked={String(S.letra || 0) == v} onChange={() => cambia(() => S.letra = +v)} />{n}</label>)}</fieldset>
    <label>Dólar de referencia<select id="s_casa" value={S.casa} onChange={e => cambia(() => { S.casa = e.target.value; delete S.tc; })}><option value="bolsa">MEP (bolsa)</option><option value="contadoconliqui">Contado con liquidación</option><option value="oficial">Oficial minorista</option><option value="mayorista">Mayorista</option></select></label>
    <label>Precio de mercado a usar<select id="s_base" value={S.base} onChange={e => cambia(() => S.base = e.target.value)}><option value="c">Último operado</option><option value="a">Punta vendedora</option><option value="b">Punta compradora</option></select></label>
    <div className="acc"><button type="button" className="b2" onClick={() => { if (seg == 1) { reinicia(); setSeg(2); } else setSeg(1); }}>{['Restablecer todo', 'Confirmar: borra fórmulas, valores e instrumentos propios', 'Listo, valores originales'][seg]}</button><button className="b1">Cerrar</button></div>
  </form></dialog>;
}
export default function App() {
  useCalcu(); const [r, setR] = useState(ruta()), dlg = useRef();
  const prev = useRef(r == 'tablero' ? 'inicio' : r);
  useEffect(() => { if (r != 'tablero') prev.current = r; }, [r]);
  const completa = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else (d.querySelector('.tablero') || d.documentElement).requestFullscreen?.().catch(() => {}); };
  useEffect(() => { const h = location.hash.slice(1); if (ALIAS[h] && ALIAS[h] != 'fuentes') setTimeout(() => document.getElementById(h)?.scrollIntoView(), 60); }, [r]);
  useEffect(() => { const f = () => { setR(ruta()); const h = location.hash.slice(1); if (ALIAS[h] && ALIAS[h] != 'fuentes') setTimeout(() => document.getElementById(h)?.scrollIntoView(), 60); else scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.dataset.tema = S.tema; document.documentElement.dataset.letra = S.letra || 0; });
  useEffect(() => { document.title = r == 'inicio' ? 'Calcu' : 'Calcu · ' + (MENU.flatMap(x => x[1]).find(x => x[0] == r)?.[1] || 'Tablero de Datos'); }, [r]);
  useEffect(() => { actualiza(); const i = setInterval(() => { if (!document.hidden) actualiza(); }, CADA.precios), v = () => { if (!document.hidden) actualiza(); }; document.addEventListener('visibilitychange', v); return () => { clearInterval(i); document.removeEventListener('visibilitychange', v); }; }, []);
  const V = VISTAS[r];
  /* Pestaña nueva del tablero: solo el tablero, sin el menú de Calcu */
  if (SOLO) return <Tablero solo />;
  return <>
    <header><a href="#inicio"><b>Calcu</b><span>La calculadora de CREVA</span></a>
      <nav id="nav" aria-label="Principal">{NAV.map(([k, n]) => <a key={k} href={'#' + k} aria-current={k == r ? 'page' : undefined}>{n}</a>)}</nav>
      <div className="hder"><div className="hbtn">
      <a id="btab" href={r == 'tablero' ? '#' + prev.current : '#tablero'} aria-current={r == 'tablero' ? 'page' : undefined} title={r == 'tablero' ? 'Volver a la sección anterior' : 'Abrir el Tablero de Datos'}>Tablero de Datos</a>
      <button id="pcomp" type="button" aria-label="Pantalla completa" title="Pantalla completa" onClick={completa}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      <button id="cfg" aria-haspopup="dialog" aria-label="Configuración" title="Configuración" onClick={() => dlg.current.showModal()}><svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={TUERCA} /></svg></button></div>
      <Radio /></div></header>
    <main className={r == "inicio" ? "vini" : r == "tablero" ? "vtab" : undefined}><V key={r} /></main><Config dlg={dlg} /></>;
}
