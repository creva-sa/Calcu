/* Gráfico de burbujas: una burbuja por grupo, ubicada según dos ejes, con sus subgrupos (y, si se pide, sus tenencias)
   empaquetados adentro. El área de cada burbuja es proporcional al monto en pesos. */
import { useEffect, useRef, useState } from 'react';
import { hierarchy, pack } from 'd3-hierarchy';
import { N, pasoLindo } from '../lib/util.js';

const EJES = {
  pc: ['% de la cartera', g => g.w * 100, v => N(v, v < 10 ? 1 : 0) + '%'],
  usd: ['Monto en dólares (USD)', g => g.usd, v => v >= 1e6 ? N(v / 1e6, 1) + ' M' : v >= 1e3 ? N(v / 1e3, 0) + ' mil' : N(v, 0)],
  n: ['Cantidad de tenencias', g => g.subs.reduce((a, s) => a + s.t.length, 0), v => N(v, 0), 1],
  ns: ['Cantidad de subgrupos', g => g.subs.length, v => N(v, 0), 1],
  conc: ['Peso del subgrupo mayor dentro del grupo (%)', g => g.subs[0].wg * 100, v => N(v, 0) + '%']
};
const corta = (s, px) => { s = String(s); const m = Math.max(3, Math.floor(px / 6.3)); return s.length > m ? s.slice(0, m - 1) + '…' : s; };

export default function Burbujas({ A }) {
  const box = useRef(), [W, setW] = useState(0), [ex, setEx] = useState('pc'), [ey, setEy] = useState('n'), [tk, setTk] = useState(false), [tip, setTip] = useState(null);
  useEffect(() => { const e = box.current, f = () => setW(e.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(e); return () => ro.disconnect(); }, []);
  const dlc = A.PAS?.length ? 'de los activos' : 'de la cartera', G = A.G.filter(g => g.ars > 0), H = W < 600 ? 400 : 540, L = 66, R = 18, T = 18, B = 58, pw = W - L - R, ph = H - T - B;
  let cont = null;
  if (W > 200 && G.length) {
    const rMax = Math.min(pw, ph) * (G.length > 8 ? .15 : .19), mA = Math.max(...G.map(g => g.ars));
    const esc = (vals, p0, p1, dir, ent) => {
      const a = 0, b = Math.max(...vals, 1e-9), s = (p1 - p0 - 1.6 * rMax) / (b - a), lo = p0 + rMax * .8;
      const d0 = a - (lo - p0) / s, d1 = b + (p1 - lo - (b - a) * s) / s, st0 = pasoLindo(d1 - Math.max(0, d0), 5), st = ent ? Math.max(1, Math.round(st0)) : st0;
      const px = v => dir ? lo + (v - a) * s : p1 - (lo - p0) - (v - a) * s;
      const ticks = []; for (let v = Math.ceil(Math.max(0, d0) / st) * st; v <= d1 + 1e-9; v += st) ticks.push(+v.toFixed(10));
      return { px, ticks };
    };
    const ej = k => k == 'pc' && A.PAS?.length ? ['% de los activos', ...EJES.pc.slice(1)] : EJES[k], fx = ej(ex), fy = ej(ey), X = esc(G.map(fx[1]), L, W - R, 1, fx[3]), Y = esc(G.map(fy[1]), T, H - B, 0, fy[3]);
    const pos = G.map(g => {
      const r = Math.max(12, rMax * Math.sqrt(g.ars / mA)), x0 = X.px(fx[1](g)), y0 = Y.px(fy[1](g));
      return { g, r, x0, y0, cx: x0, cy: y0 };
    });
    /* Las burbujas que caen en el mismo lugar se separan lo justo para que no se tapen; una línea las une a su punto exacto */
    for (let it = 0; it < 200; it++) {
      let mov = 0;
      for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i], b = pos[j]; let dx = b.cx - a.cx, dy = b.cy - a.cy, d = Math.hypot(dx, dy); const m = a.r + b.r + 3;
        if (d >= m) continue; if (d < .01) { dx = 1; dy = .3 * (j % 2 ? 1 : -1); d = Math.hypot(dx, dy); }
        const k = (m - d) / d / 2, wa = b.r / (a.r + b.r), wb = a.r / (a.r + b.r); a.cx -= dx * k * wa * 2; a.cy -= dy * k * wa * 2; b.cx += dx * k * wb * 2; b.cy += dy * k * wb * 2; mov++;
      }
      for (const q of pos) { q.cx = Math.min(W - R - q.r, Math.max(L + q.r, q.cx)); q.cy = Math.min(H - B - q.r, Math.max(T + q.r, q.cy)); }
      if (!mov) break;
    }
    const bur = pos.map(({ g, r, cx, cy, x0, y0 }) => {
      const raiz = hierarchy({ children: g.subs.map(s => ({ s, children: tk && s.p.length > 1 ? s.p.map(p => ({ p, s })) : undefined })) })
        .sum(d => d.children ? 0 : d.p ? d.p.ars : d.s.ars).sort((a, b) => b.value - a.value);
      pack().size([2 * r, 2 * r]).padding(d => d.depth == 0 ? Math.max(3, r * .07) : 2)(raiz);
      return { g, r, cx, cy, x0, y0, nodos: raiz.descendants().filter(d => d.depth > 0).map(d => ({ ...d, x: d.x + cx - r, y: d.y + cy - r })) };
    }).sort((a, b) => b.r - a.r);
    /* Nombres de grupo: se escriben de mayor a menor y se omiten los que se pisarían; todos están en la leyenda */
    const caj = [];
    for (const q of bur) {
      const t = corta(q.g.n, Math.max(90, q.r * 2.4)) + ' · ' + N(q.g.w * 100, 1) + '%', w = t.length * 6.6, y = Math.max(T + 12, q.cy - q.r - 6), bx = [q.cx - w / 2, y - 12, q.cx + w / 2, y + 3];
      const choca = caj.some(o => bx[0] < o[2] && bx[2] > o[0] && bx[1] < o[3] && bx[3] > o[1]) || bur.some(o => o != q && Math.hypot(Math.max(bx[0], Math.min(o.cx, bx[2])) - o.cx, Math.max(bx[1], Math.min(o.cy, bx[3])) - o.cy) < o.r);
      if (!choca) { caj.push(bx); q.et = [t, y]; }
    }
    const muestra = (e, n) => { const b = box.current.getBoundingClientRect(); setTip({ x: e.clientX - b.left, y: e.clientY - b.top, n }); };
    const txt = (d, g) => d.data.p ? [d.data.p.t, [[dlc, N(d.data.p.w * 100) + '%'], ['del subgrupo ' + d.data.s.n, N(d.data.p.ars / d.data.s.ars * 100) + '%'], ['en pesos', '$ ' + N(d.data.p.ars)], ['en dólares', 'USD ' + N(d.data.p.usd)]]]
      : [d.data.s.n + ' · ' + g.n, [[dlc, N(d.data.s.w * 100) + '%'], ['del grupo', N(d.data.s.wg * 100) + '%'], ['en pesos', '$ ' + N(d.data.s.ars)], ['en dólares', 'USD ' + N(d.data.s.usd)], ['tenencias', d.data.s.t.join(', ')]]];
    cont = <svg viewBox={`0 0 ${W} ${H}`} style={{ height: H }} role="img" aria-label="Burbujas de grupos y subgrupos. Los valores están en la leyenda.">
      {Y.ticks.map(v => <g key={'y' + v}><path className={'gr' + (v ? '' : ' cero')} d={`M${L} ${Y.px(v)}H${W - R}`} /><text x={L - 8} y={Y.px(v) + 4} textAnchor="end">{fy[2](v)}</text></g>)}
      {X.ticks.map(v => <g key={'x' + v}><path className="gr" d={`M${X.px(v)} ${T}V${H - B}`} /><text x={X.px(v)} y={H - B + 18} textAnchor="middle">{fx[2](v)}</text></g>)}
      <path className="eje" d={`M${L} ${T}V${H - B}H${W - R}`} />
      <text className="tl" x={(L + W - R) / 2} y={H - 12} textAnchor="middle">{fx[0]}</text>
      <text className="tl" transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">{fy[0]}</text>
      {bur.filter(q => Math.hypot(q.cx - q.x0, q.cy - q.y0) > 4).map(q => <g key={'d' + q.g.n} className="desp"><path d={`M${q.x0} ${q.y0}L${q.cx} ${q.cy}`} /><circle cx={q.x0} cy={q.y0} r="3" /></g>)}
      {bur.map(({ g, r, cx, cy, nodos, et }) => <g key={g.n} className="bur">
        <circle className={'out k' + g.col} cx={cx} cy={cy} r={r} onPointerMove={e => muestra(e, [g.n, [[dlc, N(g.w * 100) + '%'], ['en pesos', '$ ' + N(g.ars)], ['en dólares', 'USD ' + N(g.usd)], [fx[0].toLowerCase(), fx[2](fx[1](g))], [fy[0].toLowerCase(), fy[2](fy[1](g))]]])} onPointerLeave={() => setTip(null)} />
        {nodos.map((d, i) => <circle key={i} className={(d.data.p ? 'tk ' : 'sb ') + 'k' + d.data.s.col} cx={d.x} cy={d.y} r={Math.max(d.r, 1)} onPointerMove={e => { e.stopPropagation(); muestra(e, txt(d, g)); }} onPointerLeave={() => setTip(null)} />)}
        {nodos.filter(d => !d.data.p && d.r > 24 && !(tk && d.children)).map((d, i) => <text key={'t' + i} className="bin" x={d.x} y={d.y} textAnchor="middle"><tspan x={d.x} dy="-.2em">{corta(d.data.s.n, d.r * 1.8)}</tspan><tspan x={d.x} dy="1.2em">{N(d.data.s.w * 100, 1)}%</tspan></text>)}
        {tk && nodos.filter(d => d.data.p && d.r > 15).map((d, i) => <text key={'p' + i} className="bin" x={d.x} y={d.y + 4} textAnchor="middle">{corta(d.data.p.t, d.r * 1.9)}</text>)}
        {et && <text className="bet" x={cx} y={et[1]} textAnchor="middle">{et[0]}</text>}
      </g>)}
    </svg>;
  }
  return <figure className="curva burb">
    <figcaption><h2>Grupos y su composición interna</h2><p>Cada burbuja grande es un grupo y su tamaño es el monto invertido. Las burbujas de adentro son sus subgrupos{tk ? ' y, dentro de ellos, cada tenencia' : ''}. Si dos grupos caen en el mismo valor, se separan un poco y una línea fina marca su punto exacto. Pasá el mouse o tocá una burbuja para ver el detalle.</p></figcaption>
    <div className="barra bctl"><label>Eje horizontal<select value={ex} onChange={e => setEx(e.target.value)}>{Object.keys(EJES).map(k => <option key={k} value={k}>{(k == "pc" && A.PAS?.length ? "% de los activos" : EJES[k][0])}</option>)}</select></label>
      <label>Eje vertical<select value={ey} onChange={e => setEy(e.target.value)}>{Object.keys(EJES).map(k => <option key={k} value={k}>{(k == "pc" && A.PAS?.length ? "% de los activos" : EJES[k][0])}</option>)}</select></label>
      <label className="chk"><input type="checkbox" checked={tk} onChange={e => setTk(e.target.checked)} />Mostrar cada tenencia dentro de su subgrupo</label></div>
    <div className="bcuerpo"><div className="lienzo kc" ref={box}>{cont}{tip && <div className="globo" style={{ left: Math.min(tip.x + 14, W - 230), top: Math.max(0, tip.y - 20) }}><b>{tip.n[0]}</b>{tip.n[1].map(([a, b]) => <span key={a}><strong>{b}</strong> {a}</span>)}</div>}</div>
    <div className="bley" style={{ maxHeight: H }}>{A.G.filter(g => g.ars > 0).map(g => <section key={g.n}><h3><i className={'sw k' + g.col} />{g.n} <span>{N(g.w * 100)}%</span></h3>
      <p>$ {N(g.ars)} · USD {N(g.usd)}</p>
      <ul>{g.subs.map(s => <li key={s.n}><i className={'sw k' + s.col} />{s.n}<span>{N(s.w * 100)}% {dlc} · {N(s.wg * 100)}% del grupo</span></li>)}</ul></section>)}</div></div>
  </figure>;
}
