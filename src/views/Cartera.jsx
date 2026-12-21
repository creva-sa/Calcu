/* Análisis de cartera: lee el Excel de tenencias y muestra la composición por grupo y subgrupo */
import { useState } from 'react';
import { useCalcu, S, R, PUB, cambia, avisa } from '../lib/store.js';
import { perfil, SECT, ORD_C, ORD_S, RV, SINC, clasif, analiza, leeArchivo, ejemplo, tcK } from '../lib/cartera.js';
import { N, fija } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, BtnCopia, Seg } from '../components/Comunes.jsx';
import { Barras } from '../components/Graficos.jsx';
import Burbujas from '../components/Burbujas.jsx';
import Riesgo from '../components/Riesgo.jsx';

const Sw = ({ c }) => <i className={'sw k' + c} />;
const pct = (x, sub) => [['de la cartera', N(x.w * 100) + '%'], ...(sub ? [['del grupo', N(x.wg * 100) + '%']] : []), ['en pesos', '$ ' + N(x.ars)], ['en dólares', 'USD ' + N(x.usd)]];
function Leyenda({ L, sub, act }) {
  return <div className="scroll"><table className="lg"><thead><tr><th>Color</th><th>{sub ? 'Subgrupo' : 'Grupo'}</th><th>{act ? '% de los activos' : '% de la cartera'}</th>{sub && <th>% del grupo</th>}<th>Monto ARS</th><th>Monto USD</th><th>Tenencias</th></tr></thead>
    <tbody>{L.map(x => <tr key={x.n}><td><Sw c={x.col} /></td><th>{x.n}</th><td>{N(x.w * 100)}%</td>{sub && <td>{N(x.wg * 100)}%</td>}<td>{N(x.ars)}</td><td>{N(x.usd)}</td><td className="tk">{(x.t || x.subs.flatMap(s => s.t)).join(', ')}</td></tr>)}</tbody></table></div>;
}
/* Perfil de la cartera: conservadora, moderada o arriesgada, con su índice de 0 a 100 */
function Perfil({ A }) {
  const P = perfil(A), CL = { c: 'pc', m: 'pm', a: 'pa' };
  return <section className="hoja perfil"><h2>PERFIL DE LA CARTERA</h2>
    <div className="pfcab"><div><span>La cartera es</span><b className={'pf' + P.per[0]}>{P.per}</b></div><div><span>Índice de riesgo</span><b>{N(P.ind, 0)}%</b></div>
      {P.apal > 1 && <div><span>Apalancamiento</span><b>{isFinite(P.apal) ? N(P.apal, 2) + ' veces' : 'Patrimonio negativo'}</b></div>}</div>
    <div className="pfreg" role="img" aria-label={`Índice de riesgo ${N(P.ind, 0)}% en una escala de 0 a 100`}><i style={{ left: P.ind + '%' }} /></div>
    <div className="pfesc"><span>Conservadora<br /><small>0–33%</small></span><span>Moderada<br /><small>34–66%</small></span><span>Arriesgada<br /><small>67–100%</small></span></div>
    <div className="pfbar" role="img" aria-label={P.B.map(b => b.n + ' ' + N(b.w * 100, 1) + '%').join(', ')}>{P.B.filter(b => b.w > 0).map(b => <span key={b.k} className={CL[b.k]} style={{ flexGrow: b.w }}>{b.w > .06 ? N(b.w * 100, 1) + '%' : ''}</span>)}</div>
    <div className="scroll"><table><thead><tr><th>Nivel</th><th>% de los activos</th><th>Monto ARS</th><th>Tenencias</th></tr></thead>
      <tbody>{P.B.map(b => <tr key={b.k}><th><i className={'sw ' + CL[b.k]} />{b.n}</th><td>{N(b.w * 100)}%</td><td>{N(b.ars)}</td><td className="tk">{b.t.join(', ') || '—'}</td></tr>)}</tbody></table></div>
    <p className="nota">Cómo se calcula: cada activo se ubica en un nivel según su clase. Conservador: liquidez, letras y bonos en pesos, cauciones colocadoras y FCI money market o de renta fija en pesos. Moderado: bonos soberanos y subsoberanos, ON y otros FCI. Arriesgado: acciones, CEDEAR, criptomonedas y FCI de renta variable. El índice pondera 0, 50 y 100 por el peso de cada nivel{P.apal > 1 ? ` (${N(P.base, 0)}%) y se multiplica por el apalancamiento que generan los pasivos, con tope 100` : ''}. Hasta 33% es conservadora, de 34% a 66% moderada y desde 67% arriesgada. Es una referencia orientativa por tipo de activo; no reemplaza el perfil de inversor del cliente.</p>
  </section>;
}
/* Reclasificación manual de una tenencia */
function reclasifica(p, campo, v) {
  cambia(() => {
    const a = clasif({ ...p }), o = (S.clas ??= {})[p.t] ??= {}, m = S.kmodo || 's'; v = v.trim();
    if (campo == 'g') fija(o, m == 'c' ? 'clase' : 'sector', v); else fija(o, m == 'c' && RV.includes(a.clase) ? 'sector' : 'sub', v);
    if (!Object.keys(o).length) delete S.clas[p.t];
  });
}
export default function Cartera() {
  useCalcu(); const [msg, setMsg] = useState(['', '']), [sobre, setSobre] = useState(false);
  const carga = async f => { if (!f) return; setMsg(['', 'Leyendo ' + f.name + '…']); try { const r = await leeArchivo(f); R.cart = r; avisa(); setMsg(['', `Se leyeron ${r.pos.length} tenencias de ${f.name}.` + (r.cero ? ` ${r.cero} sin saldo no se muestran.` : '')]); } catch (e) { setMsg(['no', e.message]); } };
  const CART = R.cart, modo = S.kmodo || 's';
  let cuerpo;
  if (!CART) cuerpo = <label className={'zona' + (sobre ? ' sobre' : '')} htmlFor="k_file"><b>Arrastrá acá el Excel de tenencias o hacé clic para elegirlo</b><span>Sirve el resumen de tenencias de ARG Securities y cualquier planilla con una columna de ticker y columnas de cantidad o montos.</span><span>Lee: comitente, número de cuenta, fecha de valuación, y por cada tenencia el ticker, la cantidad nominal y los montos en pesos y en dólares.</span></label>;
  else {
    const A = analiza(CART), M = A.m == 'c' ? 'clase de activo' : 'sector', dif = isFinite(CART.total) && Math.abs(CART.total - A.T) > Math.max(1, A.T * .005), sinc = A.P.filter(p => p.g == SINC || p.s == SINC);
    const fi = [['Comitente', CART.nombre || 'No figura en el archivo'], ['N° de cuenta', CART.cuenta || 'No figura en el archivo'], ['Fecha de valuación', CART.fecha || 'No figura'], ['Total en pesos', '$ ' + N(A.T)], ['Total en dólares', 'USD ' + N(A.TU)], ['Tenencias', A.P.length + ' en ' + A.G.length + ' grupos']];
    const colDe = n => A.G.find(g => g.n == n).col;
    cuerpo = <>
      {CART.ejemplo && <p className="nota">Datos de ejemplo, inventados para mostrar el análisis.</p>}
      <dl className="ficha">{fi.map(x => <div key={x[0]}><dt>{x[0]}</dt><dd>{x[1]}</dd></div>)}</dl>
      <p className="nota">Los montos en dólares de las tenencias en pesos se calculan con un dólar de $ {N(A.tc)}. {dif && `El total del archivo es $ ${N(CART.total)}; la diferencia con la suma de las tenencias puede deberse a filas que no son tenencias.`}{A.PAS.length > 0 && ` Los gráficos muestran solo los activos (total $ ${N(A.TA)}); los pasivos (${A.PAS.map(p => p.t).join(', ')}, $ ${N(A.TP)} en total) figuran en las tablas y se descuentan del total neto.`}{sinc.length > 0 && ` Sin clasificar: ${sinc.map(p => p.t).join(', ')}. Se asignan en la tabla de tenencias.`}</p>
      <div className="kgrid"><div className="pila">
        <figure className="curva"><figcaption><h2>Composición por {M}</h2><p>{A.PAS.length ? 'Porcentaje de los activos valuados en pesos (sin pasivos).' : 'Porcentaje de la cartera valuada en pesos.'} Tocá una barra para ir a sus subgrupos.</p></figcaption>
          <Barras id="k_g" spec={{ titulo: 'Composición por ' + M, items: A.GA.map(g => ({ n: g.n, v: g.w, col: g.col, f: pct(g) })), xl: A.m == 'c' ? 'Clase de activo' : 'Sector', yl: A.PAS.length ? '% de los activos' : '% de la cartera', clic: x => document.getElementById('kg_' + A.GA.findIndex(g => g.n == x.n))?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} />
          <Leyenda L={A.GA} act={A.PAS.length > 0} /></figure>
        <Burbujas A={{ ...A, G: A.GA }} /></div>
        <section className="hoja"><h2>GRUPOS Y SUBGRUPOS</h2><div className="scroll"><table className="arbol"><thead><tr><th>Grupo / subgrupo</th><th>% cartera</th><th>% del grupo</th><th>Monto ARS</th><th>Monto USD</th></tr></thead>
          <tbody>{A.G.flatMap(g => [<tr className="gru" key={g.n}><th><Sw c={g.col} />{g.n}</th><td>{N(g.w * 100)}%</td><td>100,00%</td><td>{N(g.ars)}</td><td>{N(g.usd)}</td></tr>,
            ...g.subs.map(s => <tr key={g.n + '|' + s.n}><th className="sg">{s.n} <small>{s.t.join(', ')}</small></th><td>{N(s.w * 100)}%</td><td>{N(s.wg * 100)}%</td><td>{N(s.ars)}</td><td>{N(s.usd)}</td></tr>)])}</tbody>
          <tfoot><tr className="st"><th>Total</th><td>100,00%</td><td /><td>{N(A.T)}</td><td>{N(A.TU)}</td></tr></tfoot></table></div></section></div>
      <Perfil A={A} />
      <Riesgo A={A} />
      <h3>Subgrupos dentro de cada grupo</h3>
      <div className="kmul">{A.GA.map((g, i) => <figure className="curva" id={'kg_' + i} key={g.n}><figcaption><h2>{g.n} · {N(g.w * 100)}% {A.PAS.length ? 'de los activos' : 'de la cartera'}</h2><p>$ {N(g.ars)} · USD {N(g.usd)} · {g.subs.length} subgrupo{g.subs.length > 1 ? 's' : ''}</p></figcaption>
        <Barras spec={{ titulo: 'Subgrupos de ' + g.n, h: 230, items: g.subs.map(s => ({ n: s.n, v: s.w, col: s.col, f: [...pct(s, 1), ['tenencias', s.t.join(', ')]] })), xl: 'Subgrupo de ' + g.n, yl: A.PAS.length ? '% de los activos' : '% de la cartera' }} />
        <Leyenda L={g.subs} sub act={A.PAS.length > 0} /></figure>)}</div>
      <section className="hoja"><h2>TENENCIAS</h2><div className="scroll"><table className="ten"><thead><tr><th>Ticker</th><th>Descripción</th><th>Tipo en el archivo</th><th>Grupo</th><th>Subgrupo</th><th>Cantidad nominal</th><th>Monto ARS</th><th>Monto USD</th><th>% cartera</th></tr></thead>
        <tbody>{A.P.map(p => <tr key={p.t + modo + p.g + p.s}><th><Sw c={colDe(p.g)} />{p.t}</th><td>{p.desc}</td><td>{p.tipo}</td>
          <td className="in"><input list="k_lg" defaultValue={p.g} aria-label={'Grupo de ' + p.t} className={p.c.man ? 'mod' : undefined} onBlur={e => e.target.value != p.g && reclasifica(p, 'g', e.target.value)} onKeyDown={e => e.key == 'Enter' && e.target.blur()} /></td>
          <td className="in"><input list="k_ls" defaultValue={p.s} aria-label={'Subgrupo de ' + p.t} onBlur={e => e.target.value != p.s && reclasifica(p, 's', e.target.value)} onKeyDown={e => e.key == 'Enter' && e.target.blur()} /></td>
          <td>{N(p.unid, p.unid % 1 ? 2 : 0)}</td><td>{N(p.ars)}</td><td>{N(p.usd)}</td><td>{N(p.w * 100)}%</td></tr>)}</tbody>
        <tfoot><tr className="st"><th colSpan="6">Total</th><td>{N(A.T)}</td><td>{N(A.TU)}</td><td>100,00%</td></tr></tfoot></table></div>
        <datalist id="k_lg">{[...new Set([...(A.m == 'c' ? ORD_C : ORD_S), ...A.G.map(g => g.n)])].map(x => <option key={x} value={x} />)}</datalist>
        <datalist id="k_ls">{[...new Set([...Object.values(SECT).map(x => x[1]), ...A.G.flatMap(g => g.subs.map(s => s.n))])].sort().map(x => <option key={x} value={x} />)}</datalist></section>
      <div className="acc"><BtnCopia txt="Copiar tablas" />{!PUB && <button className="b2" onClick={() => print()}>Imprimir o guardar en PDF</button>}{Object.keys(S.clas || {}).length > 0 && <button className="b2" onClick={() => cambia(() => S.clas = {})}>Volver a la clasificación automática</button>}</div>
    </>;
  }
  return <div onDragOver={e => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)} onDrop={e => { e.preventDefault(); setSobre(false); carga(e.dataTransfer.files[0]); }}>
    <Cab t="Análisis de cartera" d="Cargá el Excel de tenencias del comitente. Se lee en este navegador: no se envía a ningún servidor ni queda guardado al cerrar la página." />
    <div className="barra kb"><label className="b1 subir">Cargar Excel de tenencias<input type="file" id="k_file" accept=".xlsx,.xls,.xlsm,.ods,.csv" onChange={e => { carga(e.target.files[0]); e.target.value = ''; }} /></label>
      <button className="b2" onClick={() => { R.cart = ejemplo(); avisa(); setMsg(['', 'Se cargó una cartera de ejemplo.']); }}>Ver un ejemplo</button>
      <div className="seg" role="group" aria-label="Agrupar por"><span>Agrupar por</span>{[['s', 'Sector'], ['c', 'Clase de activo']].map(([k, n]) => <button key={k} aria-pressed={modo == k} onClick={() => cambia(() => S.kmodo = k)}>{n}</button>)}</div>
      <label>Dólar para pasar a USD<Num id="k_tc" value={tcK()} onValue={x => cambia(() => fija(S, 'ktc', x > 0 ? x : null))} /></label></div>
    <p id="k_msg" role="status" className={msg[0] || undefined}>{msg[1]}</p>{cuerpo}</div>;
}
export { Seg };
