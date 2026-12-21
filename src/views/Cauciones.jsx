import { useCalcu, S, cambia } from '../lib/store.js';
import { CENT, CAL, cauc, VARS_C, TS, PLZ, DT, monC, datC, labC } from '../lib/cauciones.js';
import { N, FMT, fija } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, BtnCopia, Formulas } from '../components/Comunes.jsx';

const pone = (s, k) => x => cambia(() => fija(datC()[s], k, x));
const Reset = () => <button className="b2" onClick={() => cambia(() => { if (monC() == 'USD') S.cauU = { t: {}, c: {} }; else S.cau = { t: {}, c: {} }; })}>Volver a los valores de la planilla</button>;
const Paneles = () => [['caut', 't', 'tomadora'], ['cauc', 'c', 'colocadora']].map(x => <Formulas key={x[0]} hoja={x[0]} filas={CAL(x[1])} vars={VARS_C} titulo={'Modificar fórmulas de la ' + x[2]} />);
export function Comp() {
  const v = { t: cauc('t'), c: cauc('c') };
  return <div className="scroll"><table className="comp"><caption>Comparativa de Tasas Anualizadas (TNA): Bruta vs. Neta</caption><thead><tr><th>Tipo</th><th>Tasa Bruta (TNA)</th><th>Tasa Gastos c/IVA</th><th>Tasa Neta (TNA)</th></tr></thead>
    <tbody>{[['t', 'Tomadora (Costo)'], ['c', 'Colocadora (Rend.)']].map(([s, n]) => <tr key={s}><th>{n}</th><td>{FMT.pc(v[s].tna)}</td><td>{FMT.pc(v[s].gasto_con)}</td><td>{FMT.pc(v[s].neta)}</td></tr>)}</tbody></table></div>;
}
export function TPlazo() {
  const v = { t: cauc('t'), c: cauc('c') };
  return <div className="scroll"><table className="comp"><caption>Costo y rendimiento según el plazo</caption><thead><tr><th>Días</th><th>Costo tomadora (ARS)</th><th>Resultado colocadora (ARS)</th></tr></thead>
    <tbody>{[...new Set([...PLZ, v.t.plazo, v.c.plazo])].sort((a, b) => a - b).map(n => <tr key={n}><th>{N(n, 0)}</th><td className={n == v.t.plazo ? 'act' : undefined}>{N(cauc('t', { plazo: n }).resultado)}</td><td className={n == v.c.plazo ? 'act' : undefined}>{N(cauc('c', { plazo: n }).resultado)}</td></tr>)}</tbody></table></div>;
}
function TTasa() {
  const v = { t: cauc('t'), c: cauc('c') };
  return <div className="scroll"><table className="comp"><caption>Costo y rendimiento según la tasa bruta</caption><thead><tr><th>Variación</th><th>Neta tomadora</th><th>Costo (ARS)</th><th>Neta colocadora</th><th>Resultado (ARS)</th></tr></thead>
    <tbody>{DT.map(d => { const t = cauc('t', { tna: v.t.tna + d }), c = cauc('c', { tna: v.c.tna + d }); return <tr key={d} className={d ? undefined : 'ver'}><th>{d ? (d > 0 ? '+' : '−') + N(Math.abs(d * 100), 0) + ' pp' : 'Actual'}</th><td>{FMT.pc(t.neta)}</td><td>{N(t.resultado)}</td><td>{FMT.pc(c.neta)}</td><td>{N(c.resultado)}</td></tr>; })}</tbody></table></div>;
}
export default function Cauciones() {
  useCalcu();
  return <><Cab t="Calculadora de Cauciones Bursátiles" />
    <div className="barra"><div className="seg" role="group" aria-label="Moneda de la caución"><span>Moneda</span>{[['ARS', 'Pesos (ARS)'], ['USD', 'Dólares (USD)']].map(([k, n]) => <button key={k} aria-pressed={monC() == k} onClick={() => cambia(() => S.cauMon = k)}>{n}</button>)}</div>
      <p className="nota" style={{ margin: 0 }}>Cada moneda guarda sus propios valores. En dólares, montos, intereses y gastos se expresan en USD.</p></div>
    <div className="tres">{['t', 'c'].map(s => {
      const r = CAL(s), v = cauc(s), iv = v.iva * 100;
      const fila = x => <tr key={x[0]} className={x[4]}><th>{x[1]}{/^iva_com/.test(x[0]) && ` (${N(iv, Number.isInteger(+iv.toFixed(6)) ? 0 : 2)}%)`}</th><td>{FMT[x[2]](v[x[0]])}</td></tr>;
      return <section className="hoja" key={s}><h2>{TS[s][0]} <small>({TS[s][1]})</small></h2><table><tbody>
        <tr className="sub"><th colSpan="2">1. Parámetros de Entrada</th></tr>
        {CENT.map(x => <tr key={x[0]}><th><label htmlFor={`c_${s}_${x[0]}`}>{labC(x[1])}</label></th><td className="in"><Num id={`c_${s}_${x[0]}`} fmt={x[2]} value={v[x[0]]} onValue={pone(s, x[0])} /></td></tr>)}
        <tr className="sub"><th colSpan="2">{labC('2. Liquidación (Desglose en ARS)')}</th></tr>{r.slice(0, 8).map(fila)}
        <tr className="sub"><th colSpan="2">3. Resumen de Costo / Rendimiento (TNA)</th></tr>{r.slice(8).map(fila)}</tbody></table></section>;
    })}
      <aside className="pila"><Comp /><TPlazo /><div className="acc"><Reset /><BtnCopia /></div><p className="nota">Nota: Corregido para calcular el Arancel y los Derechos de Mercado sobre el Monto Bruto (Capital + Interés), coincidiendo con la liquidación del bróker.</p></aside></div>
    <div className="dos"><Paneles /></div>
    <Comparativa sub /></>;
}
export function Comparativa({ sub }) {
  useCalcu(); const v = { t: cauc('t'), c: cauc('c') };
  return <><Cab sub={sub} id="comparativa" t="Comparativa de tasas" d="Comparte los datos con la calculadora de cauciones: lo que cambies acá también cambia allá." />
    <div className="dos"><div className="pila"><div className="scroll"><table className="comp"><caption>Parámetros de Entrada</caption><thead><tr><th></th><th>Tomadora</th><th>Colocadora</th></tr></thead>
      <tbody>{CENT.map(x => <tr key={x[0]}><th>{labC(x[1])}</th>{['t', 'c'].map(s => <td className="in" key={s}><Num id={`c_${s}_${x[0]}`} fmt={x[2]} value={v[s][x[0]]} onValue={pone(s, x[0])} aria-label={`${labC(x[1])}, ${s == 't' ? 'tomadora' : 'colocadora'}`} /></td>)}</tr>)}</tbody></table></div>
      <Comp /><div className="acc"><Reset /><BtnCopia /></div><Paneles /></div>
      <div className="pila"><TTasa /><TPlazo /></div></div></>;
}
