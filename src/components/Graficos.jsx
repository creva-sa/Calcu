/* Envoltorios React de los gráficos SVG: se redibujan al cambiar los datos o el ancho */
import { useEffect, useRef, useState } from 'react';
import { N } from '../lib/util.js';
import { trazar } from './dibujo-curva.js';
import { dibBarras } from './dibujo-barras.js';

const useAncho = (ref, f) => useEffect(() => { const e = ref.current; if (!e) return; f(); const ro = new ResizeObserver(() => requestAnimationFrame(f)); ro.observe(e); return () => ro.disconnect(); });

export function Curva({ titulo, desc, spec }) {
  const svg = useRef(), ley = useRef(), tip = useRef(), box = useRef(), rg = useRef(null);
  const [z, setZ] = useState(null), [, rep] = useState(0);
  const sp = spec && { ...spec, zoom: z, zoomA: setZ, info: r => { const a = rg.current; rg.current = r; if (!a || a.x0 != r.x0 || a.x1 != r.x1 || a.y0 != r.y0 || a.y1 != r.y1) requestAnimationFrame(() => rep(n => n + 1)); } };
  useAncho(box, () => trazar(svg.current, ley.current, tip.current, sp));
  const r = rg.current, pc = /TIR|TEM|tasa|%/i.test(spec?.yl || ''), fy = v => pc ? v * 100 : v, ty = v => pc ? v / 100 : v;
  const lee = t => { t = String(t).trim(); const v = parseFloat(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return isFinite(v) ? v : NaN; };
  const pon = (k, t) => setZ(o => { const n = { ...(o || {}) }; const v = lee(t); if (isFinite(v)) n[k] = k[0] == 'y' ? ty(v) : v; else delete n[k]; return Object.keys(n).length ? n : null; });
  const esc = f => r && setZ({ x0: Math.max(0, (r.x0 + r.x1) / 2 - (r.x1 - r.x0) * f / 2), x1: (r.x0 + r.x1) / 2 + (r.x1 - r.x0) * f / 2, y0: (r.y0 + r.y1) / 2 - (r.y1 - r.y0) * f / 2, y1: (r.y0 + r.y1) / 2 + (r.y1 - r.y0) * f / 2 });
  const campo = (k, et) => { const v = r ? (k[0] == 'y' ? fy(r[k]) : r[k]) : NaN; return <label>{et}<input type="text" inputMode="decimal" key={k + (isFinite(v) ? v.toFixed(4) : '')} defaultValue={isFinite(v) ? N(v, 2) : ''} onBlur={e => e.target.value != (isFinite(v) ? N(v, 2) : '') && pon(k, e.target.value)} onKeyDown={e => e.key == 'Enter' && e.target.blur()} /></label>; };
  const xl = spec?.xl || 'Eje X', yl = (spec?.yl || 'Eje Y') + (pc ? ' (%)' : '');
  return <figure className="curva"><figcaption><h2>{titulo}</h2><p>{desc}</p></figcaption>
    <div className="zoomc" role="group" aria-label="Zoom del gráfico">
      <fieldset><legend>{xl}</legend>{campo('x0', 'desde')}{campo('x1', 'hasta')}</fieldset>
      <fieldset><legend>{yl}</legend>{campo('y0', 'desde')}{campo('y1', 'hasta')}</fieldset>
      <div className="zb"><button type="button" className="b2" onClick={() => esc(.6)} aria-label="Acercar">＋ Acercar</button><button type="button" className="b2" onClick={() => esc(1 / .6)} aria-label="Alejar">− Alejar</button><button type="button" className="b2" disabled={!z} onClick={() => setZ(null)}>Ver todo</button></div>
      <small>Arrastrá sobre el gráfico para ampliar una zona; doble clic para volver a ver todo.{z ? ' Vista ampliada.' : ''}</small></div>
    <div className="ley" ref={ley} />
    <div className="lienzo" ref={box}><svg id="g_svg" ref={svg} tabIndex="0" role="img" aria-label={titulo + '. Los valores están en la tabla de esta página.'} /><div className="globo" ref={tip} hidden /></div></figure>;
}
export function Barras({ spec, id }) {
  const box = useRef();
  useAncho(box, () => dibBarras(box.current, spec));
  return <div className="lienzo kc" id={id} ref={box} />;
}
