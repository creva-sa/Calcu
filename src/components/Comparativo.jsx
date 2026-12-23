/* Comparativo de rendimiento: la cartera (composición actual, en USD MEP) contra SPY, Nasdaq (QQQ), SMH, XLF y XLV (en USD, con dividendos) */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCalcu, S, cambia, PUB } from '../lib/store.js';
import { H, cargaHist, series } from '../lib/riesgo.js';
import { N, fch } from '../lib/util.js';

export const REFS = [['SPY', 'S&P 500 (SPY)', '#2563eb'], ['QQQ', 'Nasdaq 100 (QQQ)', '#7c3aed'], ['SMH', 'Semiconductores (SMH)', '#ea7a00'], ['XLF', 'Financiero (XLF)', '#0f9f6e'], ['XLV', 'Salud (XLV)', '#d0357b']];
const CART = '#111827';
const PER = [['1m', '1 mes', 21], ['3m', '3 meses', 63], ['6m', '6 meses', 126], ['ytd', 'En el año', 0], ['1a', '1 año', 252], ['2a', '2 años', 504], ['max', 'Todo', 1e9]];
const pc = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x * 100) + '%' : '–';

/* Índice de la cartera: se compran hoy las proporciones actuales al inicio del período y se mantienen (sin rebalancear) */
function curvaCartera(X, w, i0, n) {
  const v = w.slice(), out = [1];
  for (let i = i0 + 1; i < n; i++) { let t = 0; for (let j = 0; j < v.length; j++) { v[j] *= 1 + (X[j].r[i] ?? 0); t += v[j]; } out.push(t); }
  return out;
}
const inicio = (f, k) => { const n = f.length; if (k == 'ytd') { const a = f[n - 1].slice(0, 4); const i = f.findIndex(x => x.slice(0, 4) == a); return Math.max(0, i - 1); } const d = PER.find(x => x[0] == k)[2]; return Math.max(0, n - 1 - d); };

export default function Comparativo({ A }) {
  useCalcu();
  useEffect(() => { if (!PUB) cargaHist(); }, []);
  const per = S.cmpPer || '1a', on = S.cmpOn || Object.fromEntries(REFS.map(r => [r[0], 1]));
  const P = A.P.filter(p => p.usd > 0), clave = P.map(p => [p.t, p.usd.toFixed(2), p.c.clase, p.c.sector, p.c.sub].join()).join('|'), ok = H.estado == 'listo' && P.length > 0;
  const B = useMemo(() => {
    if (!ok) return null;
    try {
      const d = H.d, n = d.f.length, T = P.reduce((a, p) => a + p.usd, 0), w = P.map(p => p.usd / T), X = series(P, d, 0), ref = d.ref || {};
      const calc = k => { const i0 = inicio(d.f, k); const c = curvaCartera(X, w, i0, n); const R = Object.fromEntries(REFS.filter(([t]) => ref[t]).map(([t]) => { const a = ref[t], b = a[i0] ?? a.find(x => x); return [t, a.slice(i0).map(x => (x ?? b) / b)]; })); return { i0, c, R }; };
      const tabla = PER.map(([k]) => { const q = calc(k); return [k, q.c.at(-1) - 1, Object.fromEntries(Object.entries(q.R).map(([t, a]) => [t, a.at(-1) - 1]))]; });
      return { d, calc, tabla, sus: X.reduce((a, x, j) => a + w[j] * (1 - x.propio), 0), hay: REFS.filter(([t]) => ref[t]).map(r => r[0]) };
    } catch (e) { return { mal: e.message }; }
  }, [ok, clave]);
  const cab = <h2>COMPARATIVO DE RENDIMIENTO</h2>;
  if (!B) return <section className="hoja cmp">{cab}<p className="nota" role="status">{H.estado == 'error' ? `No se pudo traer el historial de precios (${H.error}).` : P.length ? 'Trayendo el historial de precios…' : 'No hay tenencias con saldo para comparar.'}</p></section>;
  if (B.mal) return <section className="hoja cmp">{cab}<p className="nota">No se pudo armar el comparativo: {B.mal}</p></section>;
  const q = B.calc(per), f = B.d.f.slice(q.i0), toggle = t => cambia(() => { S.cmpOn = { ...on, [t]: on[t] ? 0 : 1 }; });
  const L = [{ t: 'cart', n: 'Cartera', col: CART, v: q.c, ancho: 3 }, ...REFS.filter(([t]) => on[t] && q.R[t]).map(([t, n, col]) => ({ t, n, col, v: q.R[t], ancho: 2 }))];
  return <section className="hoja cmp">{cab}
    <div className="cmpbar">
      <div className="seg" role="group" aria-label="Período">{PER.map(([k, n]) => <button key={k} type="button" aria-pressed={per == k} onClick={() => cambia(() => S.cmpPer = k)}>{n}</button>)}</div>
      <div className="cmpchips" role="group" aria-label="Índices a mostrar">
        <span className="chip fijo"><i style={{ background: CART }} />Cartera</span>
        {REFS.map(([t, n, col]) => <label key={t} className={'chip' + (on[t] ? '' : ' off') + (B.hay.includes(t) ? '' : ' nd')}><input type="checkbox" checked={!!on[t]} disabled={!B.hay.includes(t)} onChange={() => toggle(t)} /><i style={{ background: col }} />{n}</label>)}
        <button type="button" className="b2 mini" onClick={() => cambia(() => { S.cmpOn = Object.fromEntries(REFS.map(r => [r[0], 1])); })}>Todos</button>
        <button type="button" className="b2 mini" onClick={() => cambia(() => { S.cmpOn = Object.fromEntries(REFS.map(r => [r[0], 0])); })}>Ninguno</button>
      </div>
    </div>
    <Lineas L={L} f={f} />
    <div className="scroll"><table className="cmptab"><thead><tr><th>Rendimiento</th>{PER.map(([k, n]) => <th key={k} className={k == per ? 'sel' : ''}>{n}</th>)}</tr></thead>
      <tbody><tr className="cart"><th><i style={{ background: CART }} />Cartera</th>{B.tabla.map(([k, c]) => <td key={k} className={(k == per ? 'sel ' : '') + (c > 0 ? 'pos' : c < 0 ? 'neg' : '')}>{pc(c)}</td>)}</tr>
        {REFS.filter(([t]) => B.hay.includes(t)).map(([t, n, col]) => <tr key={t} className={on[t] ? '' : 'apag'}><th><i style={{ background: col }} />{n}</th>{B.tabla.map(([k, , R]) => <td key={k} className={(k == per ? 'sel ' : '') + (R[t] > 0 ? 'pos' : R[t] < 0 ? 'neg' : '')}>{pc(R[t])}</td>)}</tr>)}
        <tr className="dif"><th>Cartera contra S&amp;P 500</th>{B.tabla.map(([k, c, R]) => <td key={k} className={k == per ? 'sel' : ''}>{isFinite(R.SPY) ? (c - R.SPY > 0 ? '+' : '') + N((c - R.SPY) * 100) + ' pp' : '–'}</td>)}</tr></tbody></table></div>
    <p className="nota">La cartera se mide en dólares MEP, con la composición de hoy comprada al inicio de cada período y sin rebalancear (rinde lo que habría rendido esta misma cartera). Los ETF se miden en dólares, con dividendos reinvertidos (cierre ajustado de Yahoo Finance). Datos hasta el {fch(B.d.f.at(-1))}.{B.sus > .005 && ` El ${N(B.sus * 100, 0)}% de la cartera no tiene historial propio y usa un sustituto (detalle en el análisis de riesgo).`}{B.hay.length < REFS.length && ` Sin datos todavía: ${REFS.filter(r => !B.hay.includes(r[0])).map(r => r[0]).join(', ')}.`} Rendimientos pasados no aseguran rendimientos futuros.</p>
  </section>;
}

/* Gráfico de líneas: rendimiento acumulado desde el inicio del período */
function Lineas({ L, f }) {
  const box = useRef(), [w, setW] = useState(800), [hv, setHv] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(e => setW(Math.max(280, e[0].contentRect.width))); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const H0 = w < 600 ? 280 : 360, Lm = 54, R = 70, T = 12, Bm = 32, n = f.length;
  const vs = L.flatMap(l => l.v).filter(isFinite).map(x => x - 1); let lo = Math.min(0, ...vs), hi = Math.max(0, ...vs); const pad = (hi - lo) * .06 || .01; lo -= pad; hi += pad;
  const paso = (() => { const r = (hi - lo) / 5, e = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map(x => x * e).find(x => x >= r); })();
  const X = i => Lm + (n < 2 ? 0 : i / (n - 1) * (w - Lm - R)), Y = v => T + (1 - (v - lo) / (hi - lo)) * (H0 - T - Bm);
  const tks = []; for (let v = Math.ceil(lo / paso) * paso; v <= hi; v += paso) tks.push(v);
  const xi = [0, Math.round((n - 1) / 3), Math.round(2 * (n - 1) / 3), n - 1];
  /* etiquetas finales sin superponerse */
  const fin = L.map(l => ({ l, y: Y(l.v.at(-1) - 1) })).sort((a, b) => a.y - b.y); for (let i = 1; i < fin.length; i++) if (fin[i].y - fin[i - 1].y < 13) fin[i].y = fin[i - 1].y + 13;
  const mueve = e => { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left; setHv(Math.max(0, Math.min(n - 1, Math.round((x - Lm) / (w - Lm - R) * (n - 1))))); };
  return <div className="cmpgr" ref={box}>
    <svg width={w} height={H0} role="img" aria-label={'Rendimiento acumulado: ' + L.map(l => `${l.n} ${pc(l.v.at(-1) - 1)}`).join(', ')} onMouseMove={mueve} onMouseLeave={() => setHv(null)} onTouchStart={e => mueve(e.touches[0] ? { currentTarget: e.currentTarget, clientX: e.touches[0].clientX } : e)}>
      {tks.map(v => <g key={v}><line x1={Lm} x2={w - R} y1={Y(v)} y2={Y(v)} className={Math.abs(v) < 1e-12 ? 'cero' : 'gr'} /><text x={Lm - 6} y={Y(v) + 4} textAnchor="end">{Math.abs(v) < 1e-12 ? "0" : N(v * 100, paso < .01 ? 1 : 0)}%</text></g>)}
      {xi.map((i, k) => <text key={k} x={X(i)} y={H0 - 10} textAnchor={k == 0 ? 'start' : k == 3 ? 'end' : 'middle'}>{fch(f[i])}</text>)}
      {[...L].reverse().map(l => <polyline key={l.t} points={l.v.map((v, i) => X(i) + ',' + Y(v - 1)).join(' ')} fill="none" stroke={l.col} strokeWidth={l.ancho} strokeLinejoin="round" />)}
      {fin.map(({ l, y }) => <text key={l.t} x={w - R + 6} y={y + 4} className="fin" style={{ fill: l.col }}>{pc(l.v.at(-1) - 1)}</text>)}
      {hv != null && <><line x1={X(hv)} x2={X(hv)} y1={T} y2={H0 - Bm} className="guia" />{L.map(l => <circle key={l.t} cx={X(hv)} cy={Y(l.v[hv] - 1)} r="4" fill={l.col} stroke="#fff" strokeWidth="2" />)}</>}
    </svg>
    {hv != null && <div className="cmptip" style={{ left: Math.min(X(hv) + 12, w - 200) }}><b>{fch(f[hv])}</b>{[...L].sort((a, b) => b.v[hv] - a.v[hv]).map(l => <span key={l.t}><i style={{ background: l.col }} />{l.n}: <b>{pc(l.v[hv] - 1)}</b></span>)}</div>}
  </div>;
}
