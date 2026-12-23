/* Análisis de cartera: lee el Excel de tenencias y muestra la composición por grupo y subgrupo */
import { useState } from 'react';
import { useCalcu, S, R, PUB, cambia, avisa } from '../lib/store.js';
import { perfil, pfP, COMP, SECT, ORD_C, ORD_S, RV, SINC, clasif, analiza, leeArchivo, ejemplo, tcK } from '../lib/cartera.js';
import { N, fija } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, BtnCopia, Seg } from '../components/Comunes.jsx';
import { Barras } from '../components/Graficos.jsx';
import Burbujas from '../components/Burbujas.jsx';
import Riesgo from '../components/Riesgo.jsx';
import Comparativo from '../components/Comparativo.jsx';

const Sw = ({ c }) => <i className={'sw k' + c} />;
const pct = (x, sub) => [['de la cartera', N(x.w * 100) + '%'], ...(sub ? [['del grupo', N(x.wg * 100) + '%']] : []), ['en pesos', '$ ' + N(x.ars)], ['en dólares', 'USD ' + N(x.usd)]];
function Leyenda({ L, sub, act }) {
  return <div className="scroll"><table className="lg"><thead><tr><th>Color</th><th>{sub ? 'Subgrupo' : 'Grupo'}</th><th>{act ? '% de los activos' : '% de la cartera'}</th>{sub && <th>% del grupo</th>}<th>Monto ARS</th><th>Monto USD</th><th>Tenencias</th></tr></thead>
    <tbody>{L.map(x => <tr key={x.n}><td><Sw c={x.col} /></td><th>{x.n}</th><td>{N(x.w * 100)}%</td>{sub && <td>{N(x.wg * 100)}%</td>}<td>{N(x.ars)}</td><td>{N(x.usd)}</td><td className="tk">{(x.t || x.subs.flatMap(s => s.t)).join(', ')}</td></tr>)}</tbody></table></div>;
}
/* Perfil de la cartera: se compara con carteras modelo editables y se indica cuánto coincide con cada una */
const CC = { acc: 'q1', rf: 'q2', btc: 'q3', mac: 'q4', mcr: 'q5' };
function ParamPerfil() {
  const P = pfP(), guarda = f => cambia(() => { const n = structuredClone(pfP()); f(n); S.pf = n; });
  const celda = (i, k) => <input type="number" min="0" max="100" step="1" inputMode="decimal" key={i + k + P.modelos[i][1][k]} defaultValue={P.modelos[i][1][k] || 0} aria-label={`${P.modelos[i][0]}: % de ${COMP.find(x => x[0] == k)[1]}`}
    onBlur={e => { const v = Math.max(0, +e.target.value || 0); if (v != (P.modelos[i][1][k] || 0)) guarda(n => { n.modelos[i][1][k] = v; }); }} onKeyDown={e => e.key == 'Enter' && e.target.blur()} />;
  const tx = (k, n, ej) => <label key={k}>{n}<input type="text" defaultValue={P[k]} key={k + P[k]} placeholder={ej} onBlur={e => e.target.value != P[k] && guarda(x => { x[k] = e.target.value; })} onKeyDown={e => e.key == 'Enter' && e.target.blur()} /></label>;
  return <details className="pfpar"><summary>Parametrizar carteras modelo y activos</summary>
    <div className="scroll"><table className="pfed"><thead><tr><th>Componente</th>{P.modelos.map(([n]) => <th key={n}>{n} (%)</th>)}</tr></thead>
      <tbody>{COMP.map(([k, n]) => <tr key={k}><th><i className={'sw ' + CC[k]} />{n}</th>{P.modelos.map((_, i) => <td key={i} className="in">{celda(i, k)}</td>)}</tr>)}</tbody>
      <tfoot><tr><th>Total</th>{P.modelos.map(([n, m]) => { const s = COMP.reduce((a, [k]) => a + (+m[k] || 0), 0); return <td key={n} className={s == 100 ? '' : 'mal'}>{N(s, 0)}%{s != 100 && ' (se reescala a 100%)'}</td>; })}</tr></tfoot></table></div>
    <div className="pftx">{tx('btc', 'Tickers que cuentan como Bitcoin', 'BTC, IBIT')}{tx('mom', 'Tickers de momentum en acciones', 'por ejemplo: NVDA, PLTR')}{tx('momCr', 'Tickers de momentum en cripto (además de las cripto que no son Bitcoin)', 'por ejemplo: ETH, SOL')}</div>
    <p className="nota">Acciones y ETF: acciones argentinas, CEDEAR y FCI de renta variable que no estén en las listas de arriba. Renta fija: liquidez, letras, bonos, ON, cauciones colocadoras y el resto de los FCI. Las criptomonedas que no son Bitcoin cuentan como momentum cripto. Los valores se guardan en este navegador.</p>
    <button type="button" className="sec" onClick={() => cambia(() => delete S.pf)}>Volver a los valores iniciales</button>
  </details>;
}
function Perfil({ A }) {
  const P = perfil(A), m = P.mejor, baja = m.coin < .5;
  return <section className="hoja perfil"><h2>PERFIL DE LA CARTERA</h2>
    <div className="pfcab"><div><span>Perfil más cercano</span><b className={'pf' + P.M.indexOf(m)}>{m.n}</b></div><div><span>Coincidencia</span><b>{N(m.coin * 100, 0)}%</b></div>
      {P.apal > 1 && <div><span>Apalancamiento</span><b>{isFinite(P.apal) ? N(P.apal, 2) + ' veces' : 'Patrimonio negativo'}</b></div>}</div>
    {(baja || P.apal > 1) && <p className="nota">{baja && `La cartera no se parece mucho a ningún modelo: coincide en menos de la mitad con el más cercano. `}{P.apal > 1 && 'Los pasivos (caución tomadora, deudas) agregan riesgo: por cada peso propio hay ' + (isFinite(P.apal) ? N(P.apal, 2) : 'más de un') + ' pesos invertidos.'}</p>}
    <div className="pfmod">{P.M.map((x, i) => <div key={x.n} className={x == m ? 'sel' : ''}><span>{x.n}</span><div className="pfm"><i className={'pf' + i} style={{ width: x.coin * 100 + '%' }} /></div><b>{N(x.coin * 100, 0)}%</b></div>)}</div>
    <div className="pfbar" role="img" aria-label={'Composición: ' + P.B.filter(b => b.w > 0).map(b => b.n + ' ' + N(b.w * 100, 1) + '%').join(', ')}>{P.B.filter(b => b.w > 0).map(b => <span key={b.k} className={CC[b.k]} style={{ flexGrow: b.w }}>{b.w > .07 ? N(b.w * 100, 0) + '%' : ''}</span>)}</div>
    <div className="scroll"><table className="pfcmp"><thead><tr><th>Componente</th><th>Cartera</th>{P.M.map(x => <th key={x.n} className={x == m ? 'sel' : ''}>{x.n}</th>)}</tr></thead>
      <tbody>{P.B.map(b => <tr key={b.k}><th><i className={'sw ' + CC[b.k]} />{b.n}{b.t.length > 0 && <small className="pftk">{b.t.join(', ')}</small>}</th><td><b>{N(b.w * 100, 1)}%</b></td>{P.M.map(x => <td key={x.n} className={x == m ? 'sel' : ''}>{N((+x.m[b.k] || 0) / x.suma * 100, 0)}%</td>)}</tr>)}</tbody>
      <tfoot><tr><th>Coincidencia</th><td />{P.M.map(x => <td key={x.n} className={x == m ? 'sel' : ''}><b>{N(x.coin * 100, 0)}%</b></td>)}<td /></tr></tfoot></table></div>
    <p className="nota">Cómo se calcula: los activos (sin pasivos) se reparten en cinco componentes y se comparan con cada cartera modelo. Coincidencia = 100% menos la mitad de la suma de las diferencias entre la cartera y el modelo; 100% es una composición idéntica. El perfil es el modelo con mayor coincidencia. Es una referencia orientativa; no reemplaza el perfil de inversor del cliente.</p>
    <ParamPerfil />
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
          <Leyenda L={A.GA} act={A.PAS.length > 0} /></figure></div>
        <section className="hoja"><h2>GRUPOS Y SUBGRUPOS</h2><div className="scroll"><table className="arbol"><thead><tr><th>Grupo / subgrupo</th><th>% cartera</th><th>% del grupo</th><th>Monto ARS</th><th>Monto USD</th></tr></thead>
          <tbody>{A.G.flatMap(g => [<tr className="gru" key={g.n}><th><Sw c={g.col} />{g.n}</th><td>{N(g.w * 100)}%</td><td>100,00%</td><td>{N(g.ars)}</td><td>{N(g.usd)}</td></tr>,
            ...g.subs.map(s => <tr key={g.n + '|' + s.n}><th className="sg">{s.n} <small>{s.t.join(', ')}</small></th><td>{N(s.w * 100)}%</td><td>{N(s.wg * 100)}%</td><td>{N(s.ars)}</td><td>{N(s.usd)}</td></tr>)])}</tbody>
          <tfoot><tr className="st"><th>Total</th><td>100,00%</td><td /><td>{N(A.T)}</td><td>{N(A.TU)}</td></tr></tfoot></table></div></section></div>
      <div className="kgrid kperf"><Burbujas A={{ ...A, G: A.GA }} /><Perfil A={A} /></div>
      <Comparativo A={A} />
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
