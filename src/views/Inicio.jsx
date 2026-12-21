import { useState } from 'react';
import { useCalcu, S, D, cambia } from '../lib/store.js';
import { nd } from '../lib/motor.js';
import { CASAS, catalogo } from '../lib/mercado.js';
import { letras, letra } from '../lib/letras.js';
import { calc } from '../lib/instrumentos.js';
import { N, FMT, hoy } from '../lib/util.js';
import { Sello } from '../components/Comunes.jsx';
import { MENU } from '../menu.js';

function TablaInst({ g, titulo, href }) {
  const C = catalogo(g); let L = Object.keys(C).map(t => [t, calc(g, t, C[t]), g == 'on' ? D.q[t + 'D']?.v || 0 : 0]);
  L = g == 'on' ? L.filter(x => isFinite(x[1].tir)).sort((a, b) => b[2] - a[2] || b[1].tir - a[1].tir).slice(0, 19) : L.sort((a, b) => a[0] < b[0] ? -1 : 1);
  return <table className="lista"><caption><a href={href}>{titulo}</a></caption><thead><tr><th>Ticker</th><th>Vence</th><th>Precio</th><th>TIR</th><th>Duration</th></tr></thead>
    <tbody>{L.map(([t, v]) => <tr key={t}><th><button onClick={() => { cambia(() => S[g] = t); location.hash = g == 'on' ? 'on' : 'bonos'; }}>{t + (g == 'on' ? 'O' : '')}</button></th><td>{C[t].vto.slice(5, 7) + '/' + C[t].vto.slice(0, 4)}</td><td>{N(v.precio)}</td><td>{FMT.pc(v.tir)}</td><td>{N(v.dur)}</td></tr>)}</tbody></table>;
}
export default function Inicio() {
  useCalcu(); const [ver, setVer] = useState(false); /* el panel de mercado arranca siempre plegado */
  return <><nav className="indice" aria-label="Secciones">{MENU.map(([t, l]) => <section key={t}><h2>{t}</h2>{l.map(x => <a key={x[0]} href={'#' + x[0]}><b>{x[1]}</b><span>{x[2]}</span></a>)}</section>)}</nav>
    <div className="panelcab"><Sello /><button type="button" className="pest" aria-expanded={ver} aria-controls="ini_panel" title={ver ? 'Ocultar el panel de mercado' : 'Mostrar el panel de mercado'} onClick={() => setVer(!ver)}><span>{ver ? 'Ocultar panel' : 'Panel de mercado: dólar, letras, bonos y ON'}</span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>
    {ver && <div className="ini" id="ini_panel">
    <div className="pila"><table className="lista"><caption>Dólar</caption><tbody>{Object.keys(CASAS).map(k => <tr key={k}><th>{CASAS[k][0].toUpperCase() + CASAS[k].slice(1)}{k == S.casa && <small> (referencia)</small>}</th><td>$ {N(D.dol[k])}</td></tr>)}</tbody></table>
      <table className="lista"><caption><a href="#letras">Letras</a></caption><thead><tr><th>Ticker</th><th>Días</th><th>Precio</th><th>TNA</th><th>TIREA</th></tr></thead>
        <tbody>{letras().filter(([, l]) => nd(l.vto) > nd(hoy())).map(([t, l]) => { const v = letra(t, l); return <tr key={t}><th>{t}</th><td>{N(v.dias, 0)}</td><td>{N(v.pizarra, 3)}</td><td>{FMT.pc(v.tna)}</td><td>{FMT.pc(v.tirea)}</td></tr>; })}</tbody></table></div>
    <div className="pila"><TablaInst g="bono" titulo="Bonos en dólares" href="#bonos" /></div>
    <div className="pila"><TablaInst g="on" titulo="ON con mayor volumen del día" href="#on" /></div>
  </div>}</>;
}
