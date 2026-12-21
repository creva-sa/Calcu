/* Riesgo de la cartera. Dos modos: solo Calcu (todo en el navegador) o Calcu + Claude (además arma un resumen sin datos personales para pegar en Claude) */
import { useEffect, useMemo, useState } from 'react';
import { S, PUB, cambia } from '../lib/store.js';
import { N, fija, fch, hoy } from '../lib/util.js';
import { H, cargaHist, mide, mcVar, proyecta, estres, golpe, factor, ESC, FACT } from '../lib/riesgo.js';
import { Num } from './Campos.jsx';
import { Seg } from './Comunes.jsx';
import Abanico from './Abanico.jsx';

const pc = (x, d = 2) => N(x * 100, d) + '%', PLZ = { 1: '1 rueda', 5: '1 semana', 21: '1 mes' };

function resumen(M, mc, E, Y, c, montos) {
  const l = [], $ = x => montos ? ` (USD ${N(x * M.T, 0)})` : '';
  l.push('Análisis de riesgo de una cartera, calculado con Calcu (CREVA) el ' + fch(hoy()) + '. Interpretalo para el asesor y prepará el informe para el cliente con la skill informe-riesgo-cartera si está disponible.', '');
  if (montos) l.push(`Valor de la cartera: USD ${N(M.T, 0)}`);
  l.push(`Historial: ${fch(M.ini)} a ${fch(M.fin)}, ${M.ruedas} ruedas, en USD MEP. Con historial propio: ${pc(M.cob, 0)} de la cartera; el resto usa sustitutos.`, '');
  l.push(`VaR y CVaR a ${PLZ[c.h]}, confianza ${c.conf * 100}%:`);
  for (const [n, x] of [['Histórico', M.hist], ['Paramétrico', M.par], ['Montecarlo', mc]]) l.push(`- ${n}: VaR ${pc(x.var)}${$(x.var)}; CVaR ${pc(x.cvar)}${$(x.cvar)}`);
  l.push(`Volatilidad anual: ${pc(M.vol)}. Caída máxima del período: ${pc(M.mdd)} (${fch(M.mddD)} a ${fch(M.mddH)}). Reducción de riesgo por diversificación: ${pc(M.div, 0)}.`, '', 'Activo | peso | volatilidad anual | aporte al riesgo | datos');
  M.act.forEach(x => l.push(`${x.t} | ${pc(x.w, 1)} | ${pc(x.vol, 1)} | ${pc(x.ap, 1)} | ${x.fte}`));
  l.push('', 'Escenarios de estrés (supuestos orientativos):'); for (const e in ESC) l.push(`- ${ESC[e][0]}: ${pc(E[e], 1)}${$(E[e])}`);
  l.push('', `Montecarlo a ${c.anios2} años, rendimiento esperado ${pc(c.mu, 1)} anual en USD (supuesto)${c.ext ? ', con un evento extremo cada 10 años en promedio' : ''}:`);
  const f = Y.b.at(-1), v = x => montos ? 'USD ' + N(x, 0) : N(x / M.T * 100, 0) + ' por cada 100 de hoy';
  l.push(`- Malo (5%): ${v(f[0])}; medio: ${v(f[2])}; muy bueno (95%): ${v(f[4])}`, `- Probabilidad de terminar con menos de lo aportado: ${pc(Y.pierde, 0)}`); if (Y.llega != null) l.push(`- Probabilidad de alcanzar el objetivo: ${pc(Y.llega, 0)}`);
  if (c.aporte) l.push(`- Incluye ${c.aporte > 0 ? 'aportes' : 'retiros'} mensuales${montos ? ' de USD ' + N(Math.abs(c.aporte), 0) : ''}.`);
  return l.join('\n');
}

export default function Riesgo({ A }) {
  useEffect(() => { if (!PUB) cargaHist(); }, []);
  const [montos, setMontos] = useState(false), [cop, setCop] = useState('');
  const c = { modo: 'a', conf: .95, h: 21, anios: 3, anios2: 5, mu: .06, aporte: 0, meta: null, ext: true, ...S.riesgo }, pon = (k, v) => cambia(() => (S.riesgo ??= {})[k] = v);
  const P = A.P.filter(p => p.usd > 0), clave = P.map(p => [p.t, p.usd.toFixed(2), p.c.clase, p.c.sector, p.c.sub].join()).join('|'), res = JSON.stringify(S.resc || 0), ok = H.estado == 'listo' && P.length > 0;
  const E = estres(P), shock = c.ext ? Math.min(0, E.paso) : 0;
  const M = useMemo(() => { if (!ok) return null; try { return mide(P, H.d, c); } catch (e) { return { mal: e.message }; } }, [ok, clave, c.conf, c.h, c.anios]);
  const mc = useMemo(() => M?.rp && mcVar(M.rp, c.h, c.conf, shock), [M, shock]);
  const Y = useMemo(() => M?.rp && proyecta(M.rp, { T: M.T, anios: c.anios2, mu: c.mu, aporte: c.aporte, shock, meta: c.meta }), [M, shock, c.anios2, c.mu, c.aporte, c.meta]);
  const cab = <div className="tit tsub" id="riesgo"><h2>Riesgo de la cartera</h2><p>Cuánto podría perder la cartera, qué activos aportan más riesgo y qué resultados podría tener. Todo en dólares MEP.</p></div>;
  if (PUB) return null;
  if (M?.mal) return <>{cab}<p className="nota" role="status">{M.mal}.</p></>;
  if (!M) return <>{cab}<p className="nota" role="status">{H.estado == 'error' ? `No se pudo traer el historial de precios (${H.error}).` : P.length ? 'Trayendo el historial de precios…' : 'No hay tenencias con saldo para analizar.'} {H.estado == 'error' && <button className="b2" onClick={cargaHist}>Probar de nuevo</button>}</p></>;
  const txt = c.modo == 'ab' ? resumen(M, mc, E, Y, c, montos) : '', F = Object.keys(FACT).filter(k => P.some(p => factor(p) == k)), uno = Math.round(1 / (1 - c.conf)), viejo = (Date.now() - Date.parse(M.fin)) / 864e5 > 7;
  const copia = async () => { try { await navigator.clipboard.writeText(txt); setCop('Resumen copiado. Pegalo en una conversación de Claude.'); } catch { setCop('No se pudo copiar. Seleccioná el texto y copialo a mano.'); } };
  return <>{cab}
    <div className="barra"><div><div className="rlab">Análisis</div><Seg label="Tipo de análisis" ops={[['a', 'Solo Calcu'], ['ab', 'Calcu + Claude']]} val={c.modo} set={v => pon('modo', v)} /></div>
      <div><div className="rlab">Plazo</div><Seg label="Plazo" ops={[[1, '1 rueda'], [5, '1 semana'], [21, '1 mes']]} val={c.h} set={v => pon('h', v)} /></div>
      <div><div className="rlab">Confianza</div><Seg label="Confianza" ops={[[.95, '95%'], [.99, '99%']]} val={c.conf} set={v => pon('conf', v)} /></div>
      <div><div className="rlab">Historial</div><Seg label="Historial" ops={[[1, '1 año'], [2, '2 años'], [3, '3 años']]} val={c.anios} set={v => pon('anios', v)} /></div></div>
    <p className="nota">{c.modo == 'a' ? 'Los datos del comitente no salen de este navegador.' : 'El cálculo es el mismo y se hace en este navegador. Solo sale el resumen que vos copies: no incluye nombre ni número de cuenta.'}</p>
    <div className="dcards">
      <div className="act"><h3>VaR histórico</h3><b>USD {N(M.hist.var * M.T, 0)}</b><span>{pc(M.hist.var)} de la cartera</span><small>En 1 de cada {uno} períodos de {PLZ[c.h]} la pérdida sería igual o mayor</small></div>
      <div className="act"><h3>CVaR histórico</h3><b>USD {N(M.hist.cvar * M.T, 0)}</b><span>{pc(M.hist.cvar)} de la cartera</span><small>Pérdida promedio en esos casos</small></div>
      <div><h3>Volatilidad anual</h3><b>{pc(M.vol, 1)}</b><span>La diversificación la reduce {pc(M.div, 0)}</span></div>
      <div><h3>Caída máxima</h3><b>{pc(M.mdd, 1)}</b><span>{fch(M.mddD)} a {fch(M.mddH)}</span><small>Con la composición actual</small></div>
      <div><h3>Datos propios</h3><b>{pc(M.cob, 0)}</b><span>de la cartera tiene historial propio</span><small>El resto usa un sustituto</small></div></div>
    <p className="nota">Historial del {fch(M.ini)} al {fch(M.fin)} ({M.ruedas} ruedas).{viejo && ' El historial tiene más de una semana de atraso.'}{M.cob < .7 && ' Más del 30% de la cartera usa sustitutos: tomá el resultado como aproximado.'}</p>
    <div className="dos rdos"><section className="hoja"><h2>VaR Y CVaR POR MÉTODO</h2><div className="scroll"><table className="lg rt"><thead><tr><th>Método</th><th>VaR %</th><th>VaR USD</th><th>CVaR %</th><th>CVaR USD</th></tr></thead><tbody>
      {[['Histórico', 'lo que ya pasó', M.hist], ['Paramétrico', 'supone distribución normal', M.par], ['Montecarlo', '20.000 simulaciones' + (c.ext ? ', con evento extremo' : ''), mc]].map(([n, s, x]) => <tr key={n}><th>{n} <small>{s}</small></th><td>{pc(x.var)}</td><td>{N(x.var * M.T, 0)}</td><td>{pc(x.cvar)}</td><td>{N(x.cvar * M.T, 0)}</td></tr>)}</tbody></table></div></section>
    <section className="hoja"><h2>ESCENARIOS DE ESTRÉS</h2><div className="scroll"><table className="lg rt"><thead><tr><th>Escenario</th><th>Resultado %</th><th>Resultado USD</th></tr></thead><tbody>{Object.keys(ESC).map(e => <tr key={e}><th>{ESC[e][0]} <small>{ESC[e][1]}</small></th><td>{pc(E[e], 1)}</td><td>{N(E[e] * M.T, 0)}</td></tr>)}</tbody></table></div></section></div>
    <details className="formulas"><summary>Modificar los supuestos de los escenarios</summary><p>Variación de cada tipo de activo en dólares MEP. Son valores orientativos, a validar por Creva. Vaciá una celda para volver al valor original.</p>
      <div className="scroll"><table className="lg rt"><thead><tr><th>Tipo de activo</th>{Object.keys(ESC).map(e => <th key={e}>{ESC[e][0]}</th>)}</tr></thead><tbody>{F.map(k => <tr key={k}><th>{FACT[k]}</th>{Object.keys(ESC).map(e => <td className="in" key={e}><Num fmt="pc" value={golpe(e, k)} mod={S.resc?.[e]?.[k] != null} aria-label={`${FACT[k]}, ${ESC[e][0]}`} onValue={v => cambia(() => fija((S.resc ??= {})[e] ??= {}, k, v != null && v >= -1 && v <= 5 ? v : null))} /></td>)}</tr>)}</tbody></table></div></details>
    <section className="hoja rsep"><h2>APORTE DE CADA ACTIVO AL RIESGO</h2><div className="scroll"><table className="lg rt"><thead><tr><th>Activo</th><th>Peso</th><th>Aporte al riesgo</th><th>Volatilidad anual</th><th className="iz">Datos usados</th></tr></thead><tbody>
      {M.act.map(x => <tr key={x.t}><th>{x.t}</th><td>{pc(x.w, 1)}</td><td className="rapo"><i style={{ width: Math.max(0, x.ap) / Math.max(M.act[0].ap, 1e-9) * 100 + 'px' }} />{pc(x.ap, 1)}</td><td>{pc(x.vol, 1)}</td><td className="tk">{x.fte}</td></tr>)}</tbody></table></div><p className="nota">Si el aporte al riesgo supera al peso, el activo suma más riesgo que dinero. Un aporte negativo reduce el riesgo del conjunto.</p></section>
    <figure className="curva rsep"><figcaption><h2>Proyección de Montecarlo</h2><p>{N(Y.N, 0)} recorridos posibles armados con tramos del historial. Es una simulación, no un pronóstico.</p></figcaption>
      <div className="barra bctl"><label>Años<select value={c.anios2} onChange={e => pon('anios2', +e.target.value)}>{[1, 3, 5, 10].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Rendimiento anual esperado en USD<Num fmt="pc" value={c.mu} onValue={v => v != null && v > -.5 && v < 1 && pon('mu', v)} /></label>
        <label>Aporte mensual en USD (negativo: retiro)<Num fmt="m" value={c.aporte} onValue={v => pon('aporte', v || 0)} /></label>
        <label>Objetivo en USD<Num fmt="m" value={c.meta} placeholder="Opcional" onValue={v => pon('meta', v > 0 ? v : null)} /></label>
        <label className="chk"><input type="checkbox" checked={c.ext} onChange={e => pon('ext', e.target.checked)} />Incluir un evento como PASO 2019 cada 10 años en promedio</label></div>
      <Abanico b={Y.b} meta={c.meta} />
      <div className="dcards rin"><div><h3>Terminar con menos de lo aportado</h3><b>{pc(Y.pierde, 0)}</b><span>de los recorridos</span></div>{Y.llega != null && <div className="act"><h3>Alcanzar el objetivo</h3><b>{pc(Y.llega, 0)}</b><span>de los recorridos</span></div>}<div><h3>Peor caída en el camino</h3><b>{pc(Y.peor, 0)}</b><span>en un recorrido medio</span></div></div>
      <div className="scroll"><table className="lg rt"><thead><tr><th>Año</th><th>Malo (5%)</th><th>Flojo (25%)</th><th>Medio</th><th>Bueno (75%)</th><th>Muy bueno (95%)</th></tr></thead><tbody>{Y.b.filter((_, i) => i && i % 12 == 0).map((x, i) => <tr key={i}><th>{i + 1}</th>{x.map((v, j) => <td key={j}>{N(v, 0)}</td>)}</tr>)}</tbody></table></div>
      <p className="nota rin">El rendimiento esperado es un supuesto tuyo: el historial solo aporta la forma de las subas y bajas. Con el evento extremo activado, el resultado medio queda por debajo de ese supuesto. No descuenta comisiones ni impuestos.</p></figure>
    {c.modo == 'ab' && <section className="hoja rsep"><h2>INFORME CON CLAUDE</h2><div className="rclaude"><p>Copiá el resumen y pegalo en Claude para obtener la interpretación y el informe para el cliente. Revisalo antes de enviarlo.</p>
      <label className="chk2"><input type="checkbox" checked={montos} onChange={e => { setMontos(e.target.checked); setCop(''); }} />Incluir los montos en dólares</label>
      <textarea readOnly rows="12" value={txt} aria-label="Resumen para Claude" onFocus={e => e.target.select()} />
      <div className="acc"><button className="b1" onClick={copia}>Copiar resumen</button><a className="b2" href="https://claude.ai/new" target="_blank" rel="noreferrer">Abrir Claude</a></div><p role="status">{cop}</p></div></section>}
    <details className="guia"><summary>Cómo se calcula y qué límites tiene</summary><ol>
      <li><b>Precios:</b> cierres diarios en pesos de data912 pasados a dólares con el MEP de ArgentinaDatos. A los bonos soberanos del catálogo se les suma el cupón y la amortización el día del corte.</li>
      <li><b>Sustitutos:</b> las letras, los pesos y los fondos en pesos siguen la variación del MEP, sin contar los intereses. Las ON usan el 30% del movimiento de los soberanos. Las acciones y los CEDEAR sin historial usan el promedio de su rubro, con la volatilidad típica de un solo activo. Calcu guarda cada día los precios que faltan y los empieza a usar al juntar 120 ruedas. La tabla de aportes indica qué se usó en cada caso.</li>
      <li><b>Composición:</b> se aplica la composición de hoy a todo el historial.</li>
      <li><b>Tendencia:</b> el VaR se mide sin la suba o baja promedio del período, para que una racha alcista no disimule el riesgo.</li>
      <li><b>Qué no mide:</b> el default de un emisor, la falta de compradores ni hechos que no ocurrieron en el período. Para eso están los escenarios de estrés.</li>
      <li><b>El VaR no es un límite de pérdida:</b> puede superarse, y el CVaR indica cuánto se perdería en promedio en ese caso.</li></ol></details>
  </>;
}
