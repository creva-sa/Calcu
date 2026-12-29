/* Obligaciones negociables y bonos: datos, flujo de fondos editable, listado y curva */
import { useCalcu, S, cambia } from '../lib/store.js';
import { nd, ds } from '../lib/motor.js';
import { catalogo, flujos } from '../lib/mercado.js';
import { BF, VARS_INST, calc, curvaInst, cortesTIR } from '../lib/instrumentos.js';
import { N, FMT, fch, fija, hoy } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, Sello, BtnCopia, Formulas } from '../components/Comunes.jsx';
import { Curva } from '../components/Graficos.jsx';
import Buscador from '../components/Buscador.jsx';
import ResumenPDF from '../components/ResumenPDF.jsx';
import { emisorON, categoria, CATS, NOTAS } from '../lib/calif.js';

const sinCeros = x => N(x, 3).replace(/,?0+$/, '');
export default function Instrumento({ g }) {
  useCalcu();
  const C = catalogo(g); if (!C[S[g]]) S[g] = Object.keys(C)[0];
  const k = S[g], o = C[k], gl = S.bg[g] || {}, on = g == 'on';
  if (!o) return <Cab t={on ? 'Obligaciones negociables' : 'Bonos'} d="No hay instrumentos vigentes en el catálogo." />;
  const v = calc(g, k, o), pb = (c, x) => cambia(() => fija(S.bg[g] ??= {}, c, x));
  const ks = Object.keys(C).sort((a, b) => on ? (C[a].n + a).localeCompare(C[b].n + b) : a.localeCompare(b));
  const [ok, od] = S.orden?.[g] || ['tir', -1];
  const tirDe = {};
  /* Filtro por calificación (solo ON): se aplica a la tabla y a la curva */
  const fc = on ? S.fcal || [] : [], pasa = q => !fc.length || fc.includes(categoria(emisorON(q).nota));
  const R = Object.entries(C).filter(([, q]) => pasa(q)).map(([t, q]) => { const w = t == k ? v : calc(g, t, q), e = on ? emisorON(q) : null; return { t, n: q.n, vto: q.vto, precio: w.ars ? w.precioP : w.precio, directo: w.directo, tir: w.tir, dur: w.dur, paridad: w.paridad, cal: e?.nota || '', calo: e?.nota ? NOTAS.indexOf(e.nota) : 99, cf: e?.fuente }; });
  for (const r of R) tirDe[r.t] = r.tir;
  const items = ks.map((x, i) => ({ t: x, et: on ? x + 'O' : x, n: C[x].n, em: on ? emisorON(C[x]).nombre : '', extra: [C[x].vto, fch(C[x].vto)].join(' '), info: 'Vence ' + fch(C[x].vto) + (isFinite(tirDe[x]) ? ' · TIR ' + FMT.pc(tirDe[x]) : ''), orden: i }));
  R.sort((a, b) => { const x = a[ok], y = b[ok]; return typeof x == 'string' ? x.localeCompare(y) * od : (isFinite(x) ? 0 : 1) - (isFinite(y) ? 0 : 1) || (x - y) * od; });
  /* Edición de una celda del flujo: se guarda en valores cada 100 VN */
  const editaFlujo = (i, c, x) => cambia(() => {
    const fl = flujos(k, o).map(y => [...y]);
    if (c == 0) { if (!x) return; fl[i][0] = x; fl.sort((a, b) => a[0] < b[0] ? -1 : 1); }
    else fl[i][c] = v.nominales > 0 ? (x || 0) / v.nominales * 100 : fl[i][c];
    (S.inst[k] ??= {}).fl = fl;
  });
  const cupon = o.cupon != null && !Array.isArray(o.cupon) ? `Cupón ${sinCeros(o.cupon)}% anual${o.frec ? ', ' + ({ 1: 'un pago', 2: 'dos pagos', 4: 'cuatro pagos', 12: 'pagos mensuales' }[o.frec] || o.frec + ' pagos') + (o.frec < 12 ? ' por año' : '') : ''}. ` : Array.isArray(o.cupon) ? 'Cupón escalonado: ' + o.cupon.map(x => sinCeros(x[1]) + '% desde ' + x[0].slice(0, 4)).join(', ') + '. ' : '';
  return <>
    <Cab t={on ? 'Obligaciones negociables' : 'Bonos'} d={on ? v.ars ? (on ? 'ON compradas' : 'Bonos comprados') + ' con pesos: el capital se pone en pesos y el flujo, la TIR y el resultado quedan en dólares.' : 'ON en dólares con flujo de fondos y TIR.' : 'Soberanos en dólares y BOPREAL con flujo de fondos y TIR. Las LECAP y BONCAP están en su sección.'} />
    <div className="barra">
      <label className="lbusca" htmlFor="i_sel">Instrumento<Buscador id="i_sel" valor={k} items={items} etiqueta={on ? 'Obligaciones negociables' : 'Bonos'} alElegir={t => cambia(() => S[g] = t)} /></label>
      {<label>Moneda<select id="i_mon" value={v.ars ? 'ARS' : 'USD'} onChange={e => pb('mon', e.target.value == 'ARS' ? 'ARS' : '')}><option value="USD">Dólares</option><option value="ARS">Pesos</option></select></label>}
      {v.ars ? <label title="Tipo de cambio con el que se pasan a dólares el capital y el precio en pesos. Por defecto, el dólar de referencia (MEP)">Dólar para pasar los pesos<Num id="i_tcc" value={v.tc0} onValue={x => pb('tcc', x)} /></label> :
      <label>Cotización<select id="i_m" value={gl.m || 'D'} onChange={e => pb('m', e.target.value)}><option value="D">Dólar MEP (D)</option><option value="C">Dólar cable (C)</option><option value="P">Pesos ÷ dólar de referencia</option></select></label>}
      <label>Fecha de negociación<input type="date" id="i_fecha" value={ds(v.neg)} onChange={e => pb('fecha', e.target.value == hoy() ? '' : e.target.value)} /></label>
      <label>Plazo<select id="i_liq" value={gl.liq ?? 1} onChange={e => pb('liq', +e.target.value)}><option value="0">CI</option><option value="1">24 h</option></select></label>
      <label>Comisión<Num id="i_com" fmt="pc" value={v.comision} onValue={x => pb('com', x)} /></label>
    </div><Sello />
    <div className="trio duo">
      <div className="pila"><section className="hoja"><h2>{on ? `ON ${o.n.toUpperCase()} (${v.ars ? o.ars || k + 'O' : k + 'O'})${v.ars ? ' · EN PESOS' : ''}` : v.ars ? `${o.ars || k} · EN PESOS` : k + (gl.m == 'C' ? 'C' : gl.m == 'P' ? '' : 'D')}</h2><table><tbody>
        <tr><th><label htmlFor="i_capital">CAPITAL INICIAL ({v.ars ? '$' : 'USD'})</label></th><td className="in"><Num id="i_capital" value={v.ars ? v.capitalP : v.capital} onValue={x => cambia(() => { const b = S.bg[g] ??= {}; fija(b, v.ars ? 'capitalP' : 'capital', x); delete b.vn; })} /></td></tr>
        {v.ars && <tr><th>Capital en dólares <small>(pesos ÷ dólar elegido)</small></th><td>{FMT.usd(v.capital)}</td></tr>}
        <tr><th>VENCIMIENTO</th><td>{fch(o.vto)}</td></tr>
        <tr><th><label htmlFor="i_precio">PRECIO MERCADO ({v.ars ? '$' : 'USD'} cada 100 VN)</label></th><td className="in"><Num id="i_precio" fmt="p" mod={S.inst[k]?.[v.ars ? 'precioP' : 'precio'] != null} value={v.ars ? v.precioP : v.precio} onValue={x => cambia(() => fija(S.inst[k] ??= {}, v.ars ? 'precioP' : 'precio', x))} /></td></tr>
        {v.ars && <tr><th>Precio equivalente en dólares <small>(cada 100 VN)</small></th><td>{N(v.precio, 3)}</td></tr>}
        <tr><th><label htmlFor="i_vn">CANTIDAD DE NOMINALES</label>{v.vnFijo ? <small> (fijada: el capital se recalcula)</small> : null}</th><td className="in"><Num id="i_vn" fmt="n" mod={v.vnFijo} value={v.nominales} onValue={x => pb('vn', x > 0 ? Math.round(x) : undefined)} /></td></tr>
        <tr className="ver"><th>RENDIMIENTO DIRECTO <small>(intereses de 12 meses / capital)</small></th><td>{FMT.pc(v.directo)}</td></tr>
        <tr className="ver"><th>TIR{v.ars ? <small> en dólares</small> : null}</th><td>{FMT.pc(v.tir)}</td></tr>
        {v.ars && <tr><th>Dólar implícito <small>(precio en pesos / precio en USD MEP)</small></th><td>{isFinite(v.tcImp) ? '$ ' + N(v.tcImp) : '–'}</td></tr>}
        <tr><th>Paridad <small>(precio / valor técnico)</small></th><td title={`Valor técnico ${N(v.vt, 3)} c/100 VN: residual ${N(v.residual, 2)} + intereses corridos ${N(v.corrido, 3)}`}>{isFinite(v.paridad) ? N(v.paridad * 100) + '%' : '–'}</td></tr><tr><th>Duration (años)</th><td>{N(v.dur)}</td></tr><tr><th>Resultado neto al vencimiento</th><td>{FMT.usd(v.res)}</td></tr>
      </tbody></table><p className="nota">{cupon}{v.ars ? `Se compra con la especie en pesos; el capital y el precio se pasan a dólares con $ ${N(v.tc0)}. Flujo y resultado en dólares. ` : ""}{o.ley ? 'Ley ' + o.ley + '. ' : ''}Flujo: {S.inst[k]?.fl ? 'modificado por vos' : o.src}.</p></section>
        <table className="comp"><caption>TIR según el precio de compra</caption><thead><tr><th>Variación</th><th>Precio</th><th>Rend. directo</th><th>TIR</th></tr></thead>
          <tbody>{[-.05, -.03, -.02, -.01, 0, .01, .02, .03, .05].map(d => { const w = d ? calc(g, k, o, (v.ars ? v.precioP : v.precio) * (1 + d)) : v; return <tr key={d} className={d ? undefined : 'ver'}><th>{d ? (d > 0 ? '+' : '−') + N(Math.abs(d) * 100, 0) + '%' : 'Actual'}</th><td>{N(v.ars ? w.precioP : w.precio)}</td><td>{FMT.pc(w.directo)}</td><td>{FMT.pc(w.tir)}</td></tr>; })}</tbody></table>
        <div className="acc"><button className="b2" onClick={() => cambia(() => { delete S.inst[k]; delete S.bg[g]; })}>Volver a los valores automáticos</button><BtnCopia /><a className="b2" href="#fuentes">Agregar {on ? 'una ON' : 'un bono'}</a></div></div>
      <section className="hoja"><h2>FLUJO DE FONDOS</h2><div className="scroll alto"><table className="flu"><thead><tr><th>FECHA</th><th>INVERSIÓN</th><th>INTERESES</th><th>AMORT</th><th>INT + AMORT</th></tr></thead><tbody>
        <tr><td>{FMT.f(v.t0)}</td><td>{N(-v.capital)}</td><td /><td /><td>{N(-v.capital)}</td></tr>
        {v.fut.map(x => <tr key={x.i + x.d}><td className="in"><input type="date" aria-label="Fecha del pago" defaultValue={x.d} onBlur={e => e.target.value != x.d && editaFlujo(x.i, 0, e.target.value)} /></td><td />
          <td className="in"><Num aria-label="Intereses" value={x.int} onValue={y => editaFlujo(x.i, 1, y)} /></td>
          <td className="in"><Num aria-label="Amortización" value={x.am || null} onValue={y => editaFlujo(x.i, 2, y)} /></td><td>{N(x.int + x.am)}</td></tr>)}
        <tr className="st"><th colSpan="4">TOTAL</th><td>{N(v.total)}</td></tr></tbody></table></div></section>
    </div>
      <ResumenPDF g={g} k={k} v={v} />
      <section className="hoja todas"><h2>{on ? 'TODAS LAS ON' : 'TODOS LOS BONOS'}</h2>{on && <FiltroCal C={C} fc={fc} />}<div className="scroll alto"><table className="lista"><thead><tr>
        {[['t', 'Ticker'], ['n', on ? 'Empresa' : 'Bono'], ['vto', 'Vencimiento'], ['precio', v.ars ? 'Precio $' : 'Precio USD'], ['directo', 'Directo'], ['tir', 'TIR'], ['dur', 'Dur.'], ['paridad', 'Paridad'], ...(on ? [['calo', 'Calif.']] : [])].map(x => <th key={x[0]}><button onClick={() => cambia(() => { (S.orden ??= {})[g] = [x[0], ok == x[0] ? -od : 1]; })}>{x[1]}</button></th>)}</tr></thead>
        <tbody>{R.map(r => <tr key={r.t} className={r.t == k ? 'act' : undefined}><th><button onClick={() => cambia(() => S[g] = r.t)}>{r.t + (on ? 'O' : '')}</button></th><td>{r.n}</td><td>{fch(r.vto)}</td><td>{N(r.precio)}</td><td>{FMT.pc(r.directo)}</td><td>{FMT.pc(r.tir)}</td><td>{N(r.dur)}</td><td>{isFinite(r.paridad) ? N(r.paridad * 100) + '%' : '–'}</td>{on && <td className="cal" title={r.cf ? 'Fuente: ' + r.cf : 'Sin calificación cargada'}>{r.cal || '–'}</td>}</tr>)}</tbody></table></div></section>
    <Curva titulo={on ? 'Curva de obligaciones negociables' : 'Curvas de bonos en dólares'} desc="TIR de cada instrumento según su duration, con la cotización elegida arriba. Tocá un punto para abrirlo. La tendencia no toma los de menos de 0,25 años."
      spec={{ ...curvaInst(g, R), clic: t => cambia(() => S[g] = t) }} />
    <div className="rgtir"><label htmlFor={'rg_' + g}>Rangos de TIR para los colores de la curva (cortes en %, separados por punto y coma)</label>
      <input id={'rg_' + g} type="text" key={cortesTIR(g).join()} defaultValue={cortesTIR(g).map(x => N(x * 100, 2).replace(/,?0+$/, '')).join('; ')}
        onBlur={e => { const l = e.target.value.split(/[;\s]+/).map(x => parseFloat(x.replace(',', '.')) / 100).filter(isFinite).sort((a, b) => a - b).slice(0, 5); cambia(() => { (S.rangos ??= {})[g] = l; }); }} onKeyDown={e => e.key == 'Enter' && e.target.blur()} />
      <button type="button" className="b2" onClick={() => cambia(() => { if (S.rangos) delete S.rangos[g]; })}>Valores iniciales</button></div>
    <Formulas hoja="inst" filas={BF} vars={VARS_INST} /></>;
}
/* Filtro por calificación y tabla editable de calificaciones por emisor */
function FiltroCal({ C, fc }) {
  const E = new Map(); for (const q of Object.values(C)) { const e = emisorON(q); const x = E.get(e.clave) || E.set(e.clave, { ...e, n: 0 }).get(e.clave); x.n++; }
  const cuenta = Object.fromEntries(CATS.map(c => [c, [...E.values()].filter(e => categoria(e.nota) == c).reduce((a, e) => a + e.n, 0)]));
  const tog = c => cambia(() => { const l = new Set(S.fcal || []); l.has(c) ? l.delete(c) : l.add(c); S.fcal = [...l]; });
  return <div className="fcal"><strong className="fcalt">Filtrar por calificación</strong>
    <div className="fcalb" role="group" aria-label="Filtrar por calificación">{CATS.map(c => <label key={c} className={'chip' + (fc.includes(c) ? ' on' : '')}><input type="checkbox" checked={fc.includes(c)} onChange={() => tog(c)} />{c} <small>({cuenta[c]})</small></label>)}
      {fc.length > 0 && <button type="button" className="b2 mini" onClick={() => cambia(() => { S.fcal = []; })}>Ver todas</button>}</div>
    <p className="nota">Calificación del emisor en escala nacional (FIX "(arg)" o Moody's Local ".ar"). Sin ninguna categoría marcada se ven todas; el filtro se aplica a la tabla y a la curva. Una ON puede tener una nota distinta a la de su emisor: se corrige abajo.</p>
    <details className="calx"><summary>Calificaciones por emisor ({E.size})</summary><div className="scroll alto"><table className="lista"><thead><tr><th>Emisor</th><th>ON</th><th>Calificación</th><th>Fuente</th></tr></thead>
      <tbody>{[...E.values()].sort((a, b) => (a.nota ? NOTAS.indexOf(a.nota) : 99) - (b.nota ? NOTAS.indexOf(b.nota) : 99) || a.nombre.localeCompare(b.nombre)).map(e => <tr key={e.clave}><th style={{ textAlign: 'left' }}>{e.nombre}</th><td>{e.n}</td>
        <td className="in"><select aria-label={'Calificación de ' + e.nombre} value={e.nota || ''} onChange={ev => cambia(() => { (S.calif ??= {})[e.clave] = ev.target.value; })}><option value="">Sin dato</option>{NOTAS.map(n => <option key={n}>{n}</option>)}</select></td>
        <td className="fby">{e.fuente || '—'}{S.calif?.[e.clave] !== undefined && <> · <button type="button" className="lnk" onClick={() => cambia(() => { delete S.calif[e.clave]; })}>volver al valor inicial</button></>}</td></tr>)}</tbody></table></div></details>
  </div>;
}
export { nd };
