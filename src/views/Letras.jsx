import { useState } from 'react';
import { useCalcu, S, D, cambia } from '../lib/store.js';
import { nd, ds, dias360, masMeses } from '../lib/motor.js';
import { esHabil } from '../lib/fechas.js';
import { CASAS, tcRef } from '../lib/mercado.js';
import { LF, FL, VARS_LET, ZC, ZF, letras, letra, filaL, curvaLetras } from '../lib/letras.js';
import { N, FMT, fija, hoy, inTxt } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, Sello, BtnCopia, Formulas, Seg } from '../components/Comunes.jsx';
import { Curva } from '../components/Graficos.jsx';

const setLet = (t, k, x) => cambia(() => fija(S.let[t] ??= {}, k, x));
const Venc = () => <label className="chk"><input type="checkbox" id="g_venc" checked={!!S.venc} onChange={e => cambia(() => S.venc = e.target.checked)} />Mostrar vencidas</label>;

/* Celda editable de la planilla según su tipo */
function Celda({ t, r, v }) {
  const [k, n, f] = r, x = v[k], et = n + ' ' + t, mod = S.let[t]?.[k] != null;
  if (f == 'd') return <input type="date" aria-label={et} className={mod ? 'mod' : undefined} value={isFinite(x) ? ds(x) : ''} onChange={e => setLet(t, k, e.target.value)} />;
  if (f == 'liq') return <select aria-label={et} value={x} onChange={e => setLet(t, k, +e.target.value)}><option value="0">CI</option><option value="1">24 h</option></select>;
  if (f == 'txt') return <input aria-label={et} value={x ?? ''} onChange={e => setLet(t, k, e.target.value)} />;
  return <Num aria-label={et} fmt={f} mod={mod} value={k == 'tasa' && !x ? null : x} onValue={y => setLet(t, k, y)} />;
}
export default function Letras() {
  useCalcu(); const [busca, setBusca] = useState('');
  const vis = S.vl || 'c', L = letras(), C = ZC.filter(c => vis == 'c' || c[2]), g = S.letg;
  const filas = L.map(([t, l]) => ({ t, l, z: filaL(t, l) })), [ok, od] = S.orden?.let || ['vto', 1];
  filas.sort((a, b) => { const x = a.z[ok], y = b.z[ok]; return typeof x == 'string' ? x.localeCompare(y) * od : (isFinite(x) ? 0 : 1) - (isFinite(y) ? 0 : 1) || (x - y) * od; });
  const est = filas.filter(f => f.z.est).map(f => f.t), T = { monto: 0, total: 0, pf: 0, vs: 0 };
  for (const { z } of filas) if (z.monto > 0 && z.dias > 0) { T.monto += z.monto; T.total += z.total; T.pf += z.pf; T.vs += z.vs; }
  const ordena = k => cambia(() => { const a = S.orden?.let || ['vto', 1]; (S.orden ??= {}).let = [k, a[0] == k ? -a[1] : 1]; });
  const tot = k => k == 'monto' ? N(T.monto) : k == 'total' ? FMT.ars(T.total) : k == 'directo' && T.monto ? FMT.pc(T.total / T.monto - 1) : k == 'pf' ? FMT.ars(T.pf) : k == 'vs' ? ZF.vs(T.monto ? T.vs : NaN) : '';
  const cls = (k, x) => /^(cambio|directo|vs)$/.test(k) ? x > 0 ? 'si' : x < 0 ? 'no' : undefined : undefined;
  const M = Object.fromEntries(FL.map(x => [x[0], x]));
  return <><Cab t="LECAP y BONCAP" d={vis == 'p' ? 'Planilla original por columnas. Al vaciar una celda editable vuelve el dato automático.' : vis == 's' ? 'Precios y rendimientos. Al vaciar una celda editable vuelve el dato automático.' : 'Cargá un monto o una cantidad de nominales y se calcula el resto. Al vaciar una celda editable vuelve el dato automático.'} />
    <div className="barra bl">
      {vis != 'p' && <label className="bus">Buscar por ticker<input id="z_b" value={busca} onChange={e => setBusca(e.target.value.trim())} autoComplete="off" placeholder="S29E7" /></label>}
      <label>Comisión bróker<Num id="g_com" fmt="pc" value={g.com ?? .003} onValue={x => cambia(() => fija(S.letg, 'com', x))} /></label>
      {vis == 'c' && <><label>TNA plazo fijo<Num id="g_pf" fmt="pc" value={S.pf ?? 0} onValue={x => cambia(() => fija(S, 'pf', x))} /></label>
        <label>Mismo monto en todas $<Num id="g_mt" placeholder="0" value={S.letmt} onValue={x => cambia(() => { fija(S, 'letmt', x > 0 ? x : null); if (x > 0) S.letm = {}; })} /></label></>}
      <label>Fecha de negociación<input type="date" id="g_neg" value={g.neg ?? hoy()} onChange={e => cambia(() => fija(S.letg, 'neg', e.target.value == hoy() ? '' : e.target.value))} /></label>
      <label className="cor">Plazo<select id="g_liq" value={g.liq ?? 1} onChange={e => cambia(() => S.letg.liq = +e.target.value)}><option value="0">CI</option><option value="1">24 h</option></select></label>
      {vis != 's' && <label>{S.tc ? 'Dólar cargado a mano' : 'Dólar ' + CASAS[S.casa]}<Num id="g_tc" value={tcRef()} onValue={x => cambia(() => fija(S, 'tc', x))} /></label>}
      <Venc /><Seg label="Vista" val={vis} set={k => cambia(() => S.vl = k)} ops={[['c', 'Vista completa'], ['s', 'Vista simple'], ['p', 'Planilla']]} />
    </div><Sello />
    {vis == 'p' ? <div className="scroll"><table className="let"><thead><tr><th>LETRAS</th>{L.map(x => <th key={x[0]}>{x[0]}</th>)}</tr></thead><tbody>
      {LF.map((r, i) => r[0] == '_' ? <tr key={i} className="sep"><td colSpan={L.length + 1} /></tr> : <tr key={r[0]} className={r[4]}><th>{r[1]}</th>
        {L.map(([t, l]) => { const v = letra(t, l); return r[3] ? <td key={t}>{r[0] == 'tna' && v.dias <= 0 ? 'Vencida' : FMT[M[r[0]][2]](v[r[0]])}</td> : <td key={t} className="in"><Celda t={t} r={r} v={v} /></td>; })}</tr>)}
    </tbody></table></div>
      : <div className="scroll"><table className="cot"><thead><tr><th><button onClick={() => ordena('t')}>Ticker</button></th>{C.map(c => <th key={c[0]} title={c[3]}><button onClick={() => ordena(c[0])}>{c[1]}</button></th>)}</tr></thead>
        <tbody>{filas.filter(f => f.t.includes(busca.toUpperCase())).map(({ t, z }) => <tr key={t}><th><b>{t}</b><span className={'tag' + (t[0] == 'T' ? ' bc' : '')}>{z.tipo}</span></th>
          {C.map(([k, n]) => k == 'px' ? <td key={k} className="in"><Num id={`z_${t}_px`} fmt="p4" aria-label={n + ' ' + t} mod={S.let[t]?.pizarra != null} value={z.px} onValue={x => setLet(t, 'pizarra', x > 0 ? +(x * 100).toFixed(6) : null)} /></td>
            : k == 'monto' || k == 'cant' ? <td key={k} className="in"><Num id={`z_${t}_${k}`} placeholder="0" aria-label={n + ' ' + t} mod={S.letm?.[t]?.[k == 'monto' ? 'm' : 'c'] != null} value={z[k] > 0 ? z[k] : null} onValue={x => cambia(() => { S.letm ??= {}; if (x > 0) S.letm[t] = k == 'monto' ? { m: x } : { c: x }; else delete S.letm[t]; })} /></td>
              : <td key={k} className={cls(k, z[k])}>{k == 'tna' && z.dias <= 0 ? 'Vencida' : ZF[k](z[k])}</td>)}</tr>)}</tbody>
        {vis == 'c' && <tfoot><tr className="st"><th>Total</th>{C.map(([k]) => <td key={k}>{tot(k)}</td>)}</tr></tfoot>}</table></div>}
    <p className="nota">{est.length ? `Valor final estimado a partir de las fuentes, a confirmar: ${est.join(', ')}.` : ''}</p>
    <div className="acc"><button className="b2" onClick={() => cambia(() => { S.let = {}; S.letg = {}; S.letm = {}; delete S.letmt; delete S.pf; delete S.tc; })}>Volver a los valores automáticos</button><BtnCopia /><a className="b2" href="#fuentes">Agregar una letra</a></div>
    <Curva titulo="Curva de tasa fija: LECAP y BONCAP" desc="Tasa efectiva mensual de cada letra según los días que faltan para el vencimiento, sin comisión." spec={curvaLetras()} />
    <Formulas hoja="let" filas={FL} vars={VARS_LET} />
    <Conversion sub /></>;
}

/* --- Conversión 30/360 y herramientas de tasas --- */
const CONV = [['emision', 'Fecha Emisión', 'f', 1], ['vto', 'Fecha Vencimiento', 'f', 1, 'ver'], ['conv360', 'Plazo original (días)', 'n'], ['neg', 'Fecha de negociación/licitación', 'f'], ['liq', 'Plazo de negociación/liquidación', 'x'], ['fecha_calculo', 'Fecha Cálculo', 'f'], ['tem_emision', 'TEM de emisión (implícita)', 'pc3', 0, 'ama'], ['tecnico', 'Valor técnico a la fecha de cálculo', 'p'], ['pizarra', 'P(x) de pizarra', 'p'], ['paridad', 'Paridad', 'pc'], ['tem_mercado', 'TEM de mercado (30/360)', 'pc3', 0, 'ver']];
export function Conversion({ sub }) {
  useCalcu(); const L = letras().map(([t, l]) => [t, letra(t, l)]);
  const c = S.cv ?? {}, i = c.tasa ?? .3, d = c.dias ?? 30, tp = c.tipo || 'TNA', a = c.a || hoy(), b = c.b || masMeses(hoy(), 6), cv = (k, x) => cambia(() => fija(S.cv ??= {}, k, x));
  const tea = tp == 'TEA' ? i : tp == 'TEM' ? (1 + i) ** (365 / 30) - 1 : (1 + i * d / 365) ** (365 / d) - 1, per = (1 + tea) ** (d / 365) - 1;
  const na = nd(a), nb = nd(b); let dh = 0; for (let n = na + 1; n <= Math.min(nb, na + 2e4); n++) if (esHabil(n)) dh++;
  return <><Cab sub={sub} id="conversion" t="Conversión 30/360" d="Plazo original con meses de 30 días y la tasa efectiva mensual con la que capitaliza cada letra." />
    {!sub && <div className="barra"><Venc /></div>}
    <div className="scroll"><table className="let"><thead><tr><th>LETRAS</th>{L.map(x => <th key={x[0]}>{x[0]}</th>)}</tr></thead><tbody>
      {CONV.map(r => <tr key={r[0]} className={r[4]}><th>{r[1]}</th>{L.map(([t, v]) => r[3] ? <td key={t} className="in"><input type="date" aria-label={r[1] + ' ' + t} value={isFinite(v[r[0]]) ? ds(v[r[0]]) : ''} onChange={e => setLet(t, r[0], e.target.value)} /></td> : <td key={t}>{r[2] == 'x' ? (+v.liq ? '24 h' : 'CI') : FMT[r[2]](v[r[0]])}</td>)}</tr>)}
    </tbody></table></div>
    <p className="nota">Sin fecha de emisión no se puede calcular el plazo original: cargala en la celda editable.</p><div className="acc"><BtnCopia /></div>
    <div className="dos"><section className="hoja"><h2>Conversor de tasas</h2><table><tbody>
      <tr><th><label htmlFor="x_tasa">Tasa</label></th><td className="in"><Num id="x_tasa" fmt="pc" value={i} onValue={x => cv('tasa', x)} /></td></tr>
      <tr><th><label htmlFor="x_tipo">Expresada como</label></th><td className="in"><select id="x_tipo" value={tp} onChange={e => cv('tipo', e.target.value)}><option>TNA</option><option>TEM</option><option>TEA</option></select></td></tr>
      <tr><th><label htmlFor="x_dias">Plazo (días)</label></th><td className="in"><Num id="x_dias" fmt="n" value={d} onValue={x => cv('dias', x > 0 ? x : null)} /></td></tr>
      <tr><th>TNA para ese plazo</th><td>{FMT.pc(per * 365 / d)}</td></tr><tr><th>TEM (30 días)</th><td>{FMT.pc3((1 + tea) ** (30 / 365) - 1)}</td></tr><tr><th>TEA (365 días)</th><td>{FMT.pc(tea)}</td></tr><tr className="ver"><th>Tasa efectiva del período</th><td>{FMT.pc3(per)}</td></tr>
    </tbody></table></section>
      <section className="hoja"><h2>Días entre fechas</h2><table><tbody>
        <tr><th><label htmlFor="x_a">Desde</label></th><td className="in"><input type="date" id="x_a" value={a} onChange={e => cv('a', e.target.value)} /></td></tr>
        <tr><th><label htmlFor="x_b">Hasta</label></th><td className="in"><input type="date" id="x_b" value={b} onChange={e => cv('b', e.target.value)} /></td></tr>
        <tr className="ver"><th>Días 30/360</th><td>{N(dias360(a, b), 0)}</td></tr><tr><th>Días corridos</th><td>{N(nb - na, 0)}</td></tr><tr><th>Días hábiles</th><td>{N(dh, 0)}</td></tr><tr><th>Meses de 30 días</th><td>{N(dias360(a, b) / 30)}</td></tr><tr><th>Años (365 días)</th><td>{N((nb - na) / 365)}</td></tr>
      </tbody></table></section></div></>;
}
export { inTxt, D };
