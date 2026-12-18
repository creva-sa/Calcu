/* Envoltorios React de los gráficos SVG: se redibujan al cambiar los datos o el ancho */
import { useEffect, useRef } from 'react';
import { trazar } from './dibujo-curva.js';
import { dibBarras } from './dibujo-barras.js';

const useAncho = (ref, f) => useEffect(() => { const e = ref.current; if (!e) return; f(); const ro = new ResizeObserver(() => requestAnimationFrame(f)); ro.observe(e); return () => ro.disconnect(); });

export function Curva({ titulo, desc, spec }) {
  const svg = useRef(), ley = useRef(), tip = useRef(), box = useRef();
  useAncho(box, () => trazar(svg.current, ley.current, tip.current, spec));
  return <figure className="curva"><figcaption><h2>{titulo}</h2><p>{desc}</p></figcaption><div className="ley" ref={ley} />
    <div className="lienzo" ref={box}><svg id="g_svg" ref={svg} tabIndex="0" role="img" aria-label={titulo + '. Los valores están en la tabla de esta página.'} /><div className="globo" ref={tip} hidden /></div></figure>;
}
export function Barras({ spec, id }) {
  const box = useRef();
  useAncho(box, () => dibBarras(box.current, spec));
  return <div className="lienzo kc" id={id} ref={box} />;
}
