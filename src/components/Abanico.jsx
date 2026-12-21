/* Proyección de Montecarlo: rango de resultados por mes (5% a 95%, 25% a 75%) y resultado medio */
import { useEffect, useRef, useState } from 'react';
import { N, pasoLindo } from '../lib/util.js';

const cto = v => Math.abs(v) >= 1e6 ? N(v / 1e6, 1) + ' M' : Math.abs(v) >= 1e4 ? N(v / 1e3, 0) + ' mil' : N(v, 0);
export default function Abanico({ b, meta }) {
  const box = useRef(), [W, setW] = useState(0), [i, setI] = useState(null);
  useEffect(() => { const e = box.current, f = () => setW(e.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(e); return () => ro.disconnect(); }, []);
  const n = b.length - 1, H = W < 600 ? 300 : 360, L = 70, R = W < 600 ? 74 : 150, T = 16, B = 46;
  let g = null;
  if (W > 200) {
    const mx = Math.max(...b.map(x => x[4]), meta || 0), mn = Math.min(...b.map(x => x[0])), p = pasoLindo(mx - mn || 1, 5), y0 = Math.floor(mn / p) * p, y1 = Math.ceil(mx / p) * p;
    const X = k => L + k / n * (W - L - R), Y = v => H - B - (v - y0) / (y1 - y0) * (H - T - B), lin = q => b.map((x, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(x[q]).toFixed(1)}`).join(''), area = (a, z) => lin(z) + b.map((_, k) => { const j = n - k; return `L${X(j).toFixed(1)} ${Y(b[j][a]).toFixed(1)}`; }).join('') + 'Z';
    const ys = []; for (let v = y0; v <= y1 + p / 2; v += p) ys.push(v); const pm = n > 60 ? 24 : 12;
    /* Rótulos del final, separados para que no se pisen */
    const et = [[4, 'Muy bueno'], [2, 'Medio'], [0, 'Malo']].map(([q, t]) => ({ q, t, y: Y(b[n][q]) + 4 })); for (let k = 1; k < 3; k++) et[k].y = Math.max(et[k].y, et[k - 1].y + 15);
    const mueve = e => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(n, Math.round((e.clientX - r.left - L) / (W - L - R) * n)))); };
    g = <><svg viewBox={`0 0 ${W} ${H}`} style={{ height: H, touchAction: 'pan-y' }} role="img" tabIndex="0" aria-label="Proyección de la cartera. Los valores por año están en la tabla de abajo." onPointerMove={mueve} onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
      onKeyDown={e => { if (/Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); setI(Math.max(0, Math.min(n, (i ?? 0) + (e.key == 'ArrowRight' ? 1 : -1)))); } }}>
      {ys.map(v => <g key={v}><path className="gr" d={`M${L} ${Y(v)}H${W - R}`} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{cto(v)}</text></g>)}
      <path className="ab1" d={area(0, 4)} /><path className="ab2" d={area(1, 3)} /><path className="ab3" d={lin(2)} />
      {meta > 0 && <><path className="abm" d={`M${L} ${Y(meta)}H${W - R}`} /><text x={L + 6} y={Y(meta) - 6}>Objetivo</text></>}
      <path className="eje" d={`M${L} ${H - B}H${W - R}`} />
      {b.map((_, k) => k % pm == 0 && <text key={k} x={X(k)} y={H - B + 18} textAnchor="middle">{k ? k / 12 : 'Hoy'}</text>)}
      {et.map(x => <text key={x.q} className="xl" x={W - R + 8} y={x.y}>{W < 600 ? cto(b[n][x.q]) : `${x.t}: ${cto(b[n][x.q])}`}</text>)}
      <text className="tl" x={(L + W - R) / 2} y={H - 8} textAnchor="middle">Años</text><text className="tl" transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">Valor en USD</text>
      {i != null && <><path className="abx" d={`M${X(i)} ${T}V${H - B}`} /><circle className="abp" cx={X(i)} cy={Y(b[i][2])} r="4.5" /></>}
    </svg>
    {i != null && <div className="globo" style={{ left: X(i) + 200 > W ? X(i) - 190 : X(i) + 12, top: 20 }}><b>{i ? `Mes ${i}` : 'Hoy'}</b>{[[4, 'muy bueno (95%)'], [3, 'bueno (75%)'], [2, 'medio'], [1, 'flojo (25%)'], [0, 'malo (5%)']].map(([q, t]) => <span key={q}><strong>USD {N(b[i][q], 0)}</strong> {t}</span>)}</div>}</>;
  }
  return <><div className="ley"><span><i className="sw ab1" />9 de cada 10 resultados</span><span><i className="sw ab2" />La mitad de los resultados</span><span><i className="sw ab3" />Resultado medio</span></div><div className="lienzo kc" ref={box}>{g}</div></>;
}
