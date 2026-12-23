/* Obligaciones negociables y bonos: datos, flujo de fondos editable, listado y curva */
import { useCalcu, S, cambia } from '../lib/store.js';
import { nd, ds } from '../lib/motor.js';
import { catalogo, flujos } from '../lib/mercado.js';
import { BF, VARS_INST, calc, curvaInst, cortesTIR } from '../lib/instrumentos.js';
import { N, FMT, fch, fija, hoy } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, Sello, BtnCopia, Formulas } from '../components/Comunes.jsx';
import { Curva } from '../components/Graficos.jsx';

const sinCeros = x => N(x, 3).replace(/,?0+$/, '');
export default function Instrumento({ g }) {
  useCalcu();
  const C = catalogo(g); if (!C[S[g]]) S[g] = Object.keys(C)[0];
  const k = S[g], o = C[k], gl = S.bg[g] || {}, on = g == 'on';
  if (!o) return <Cab t={on ? 'Obligaciones negociables' : 'Bonos'} d="No hay instrumentos vigentes en el catálogo." />;
  const v = calc(g, k, o), pb = (c, x) => cambia(() => fija(S.bg[g] ??= {}, c, x));
  const ks = Object.keys(C).sort((a, b) => on ? (C[a].n + a).localeCompare(C[b].n + b) : a.localeCompare(b));
  const [ok, od] = S.orden?.[g] || ['tir', -1];
  const R = Object.entries(C).map(([t, q]) => { const w = t == k ? v : calc(g, t, q); return { t, n: q.n, vto: q.vto, precio: w.precio, directo: w.directo, tir: w.tir, dur: w.dur, paridad: w.paridad }; });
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
    <Cab t={on ? 'Obligaciones negociables' : 'Bonos'} d={on ? 'ON en dólares con flujo de fondos y TIR.' : 'Soberanos en dólares y BOPREAL con flujo de fondos y TIR. Las LECAP y BONCAP están en su sección.'} />
    <div className="barra">
      <label>Instrumento<select id="i_sel" value={k} onChange={e => cambia(() => S[g] = e.target.value)}>{ks.map(x => <option key={x} value={x}>{on ? x + 'O · ' + C[x].n : x + ' · ' + C[x].n}</option>)}</select></label>
      <label>Cotización<select id="i_m" value={gl.m || 'D'} onChange={e => pb('m', e.target.value)}><option value="D">Dólar MEP (D)</option><option value="C">Dólar cable (C)</option><option value="P">Pesos ÷ dólar de referencia</option></select></label>
      <label>Fecha de negociación<input type="date" id="i_fecha" value={ds(v.neg)} onChange={e => pb('fecha', e.target.value == hoy() ? '' : e.target.value)} /></label>
      <label>Plazo<select id="i_liq" value={gl.liq ?? 1} onChange={e => pb('liq', +e.target.value)}><option value="0">CI</option><option value="1">24 h</option></select></label>
      <label>Comisión<Num id="i_com" fmt="pc" value={v.comision} onValue={x => pb('com', x)} /></label>
    </div><Sello />
    <div className="trio">
      <div className="pila"><section className="hoja"><h2>{on ? `ON ${o.n.toUpperCase()} (${k}O)` : k + (gl.m == 'C' ? 'C' : gl.m == 'P' ? '' : 'D')}</h2><table><tbody>
        <tr><th><label htmlFor="i_capital">CAPITAL INICIAL (USD)</label></th><td className="in"><Num id="i_capital" value={v.capital} onValue={x => pb('capital', x)} /></td></tr>
        <tr><th>VENCIMIENTO</th><td>{fch(o.vto)}</td></tr>
        <tr><th><label htmlFor="i_precio">PRECIO MERCADO (USD cada 100 VN)</label></th><td className="in"><Num id="i_precio" fmt="p" mod={S.inst[k]?.precio != null} value={v.precio} onValue={x => cambia(() => fija(S.inst[k] ??= {}, 'precio', x))} /></td></tr>
        <tr><th>CANTIDAD DE NOMINALES</th><td>{FMT.n(v.nominales)}</td></tr>
        <tr className="ver"><th>RENDIMIENTO DIRECTO <small>(intereses de 12 meses / capital)</small></th><td>{FMT.pc(v.directo)}</td></tr>
        <tr className="ver"><th>TIR</th><td>{FMT.pc(v.tir)}</td></tr>
        <tr><th>Paridad <small>(precio / valor técnico)</small></th><td title={`Valor técnico ${N(v.vt, 3)} c/100 VN: residual ${N(v.residual, 2)} + intereses corridos ${N(v.corrido, 3)}`}>{isFinite(v.paridad) ? N(v.paridad * 100) + '%' : '–'}</td></tr><tr><th>Duration (años)</th><td>{N(v.dur)}</td></tr><tr><th>Resultado neto al vencimiento</th><td>{FMT.usd(v.res)}</td></tr>
      </tbody></table><p className="nota">{cupon}{o.ley ? 'Ley ' + o.ley + '. ' : ''}Flujo: {S.inst[k]?.fl ? 'modificado por vos' : o.src}.</p></section>
        <table className="comp"><caption>TIR según el precio de compra</caption><thead><tr><th>Variación</th><th>Precio</th><th>Rend. directo</th><th>TIR</th></tr></thead>
          <tbody>{[-.05, -.03, -.02, -.01, 0, .01, .02, .03, .05].map(d => { const w = d ? calc(g, k, o, v.precio * (1 + d)) : v; return <tr key={d} className={d ? undefined : 'ver'}><th>{d ? (d > 0 ? '+' : '−') + N(Math.abs(d) * 100, 0) + '%' : 'Actual'}</th><td>{N(w.precio)}</td><td>{FMT.pc(w.directo)}</td><td>{FMT.pc(w.tir)}</td></tr>; })}</tbody></table>
        <div className="acc"><button className="b2" onClick={() => cambia(() => { delete S.inst[k]; delete S.bg[g]; })}>Volver a los valores automáticos</button><BtnCopia /><a className="b2" href="#fuentes">Agregar {on ? 'una ON' : 'un bono'}</a></div></div>
      <section className="hoja"><h2>FLUJO DE FONDOS</h2><div className="scroll alto"><table className="flu"><thead><tr><th>FECHA</th><th>INVERSIÓN</th><th>INTERESES</th><th>AMORT</th><th>INT + AMORT</th></tr></thead><tbody>
        <tr><td>{FMT.f(v.t0)}</td><td>{N(-v.capital)}</td><td /><td /><td>{N(-v.capital)}</td></tr>
        {v.fut.map(x => <tr key={x.i + x.d}><td className="in"><input type="date" aria-label="Fecha del pago" defaultValue={x.d} onBlur={e => e.target.value != x.d && editaFlujo(x.i, 0, e.target.value)} /></td><td />
          <td className="in"><Num aria-label="Intereses" value={x.int} onValue={y => editaFlujo(x.i, 1, y)} /></td>
          <td className="in"><Num aria-label="Amortización" value={x.am || null} onValue={y => editaFlujo(x.i, 2, y)} /></td><td>{N(x.int + x.am)}</td></tr>)}
        <tr className="st"><th colSpan="4">TOTAL</th><td>{N(v.total)}</td></tr></tbody></table></div></section>
      <section className="hoja"><h2>{on ? 'TODAS LAS ON' : 'TODOS LOS BONOS'}</h2><div className="scroll alto"><table className="lista"><thead><tr>
        {[['t', 'Ticker'], ['n', on ? 'Empresa' : 'Bono'], ['vto', 'Vencimiento'], ['precio', 'Precio USD'], ['directo', 'Directo'], ['tir', 'TIR'], ['dur', 'Dur.'], ['paridad', 'Paridad']].map(x => <th key={x[0]}><button onClick={() => cambia(() => { (S.orden ??= {})[g] = [x[0], ok == x[0] ? -od : 1]; })}>{x[1]}</button></th>)}</tr></thead>
        <tbody>{R.map(r => <tr key={r.t} className={r.t == k ? 'act' : undefined}><th><button onClick={() => cambia(() => S[g] = r.t)}>{r.t + (on ? 'O' : '')}</button></th><td>{r.n}</td><td>{fch(r.vto)}</td><td>{N(r.precio)}</td><td>{FMT.pc(r.directo)}</td><td>{FMT.pc(r.tir)}</td><td>{N(r.dur)}</td><td>{isFinite(r.paridad) ? N(r.paridad * 100) + '%' : '–'}</td></tr>)}</tbody></table></div></section>
    </div>
    <Curva titulo={on ? 'Curva de obligaciones negociables' : 'Curvas de bonos en dólares'} desc="TIR de cada instrumento según su duration, con la cotización elegida arriba. Tocá un punto para abrirlo. La tendencia no toma los de menos de 0,25 años."
      spec={{ ...curvaInst(g, R), clic: t => cambia(() => S[g] = t) }} />
    <div className="rgtir"><label htmlFor={'rg_' + g}>Rangos de TIR para los colores de la curva (cortes en %, separados por punto y coma)</label>
      <input id={'rg_' + g} type="text" key={cortesTIR(g).join()} defaultValue={cortesTIR(g).map(x => N(x * 100, 2).replace(/,?0+$/, '')).join('; ')}
        onBlur={e => { const l = e.target.value.split(/[;\s]+/).map(x => parseFloat(x.replace(',', '.')) / 100).filter(isFinite).sort((a, b) => a - b).slice(0, 5); cambia(() => { (S.rangos ??= {})[g] = l; }); }} onKeyDown={e => e.key == 'Enter' && e.target.blur()} />
      <button type="button" className="b2" onClick={() => cambia(() => { if (S.rangos) delete S.rangos[g]; })}>Valores iniciales</button></div>
    <Formulas hoja="inst" filas={BF} vars={VARS_INST} /></>;
}
export { nd };
