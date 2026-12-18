/* LECAP y BONCAP: datos de emisión, cálculo por letra (Hoja1 de Ejemplo.xlsx) y vista por filas */
import { nd, dias360, ds } from './motor.js';
import { S, D } from './store.js';
import { aplica } from './formulas.js';
import { dias360x } from './fechas.js';
import { precio, tcRef } from './mercado.js';
import { hoy, FMT, N } from './util.js';

const LETRAS0 = [ // ticker, tipo, emisión, vencimiento, valor final c/100 VN
  ['S17L6', 'LECAP', '2026-05-28', '2026-07-17', 107.92], ['S31L6', 'LECAP', '2026-02-13', '2026-07-31', 117.68], ['S14G6', 'LECAP', '2026-04-17', '2026-08-14', 108.03], ['S31G6', 'LECAP', '', '2026-08-31', ''], ['S30N6', 'LECAP', '2025-12-15', '2026-11-30', 129.89],
  ['T15E7', 'BONCAP', '2025-01-31', '2027-01-15', 161.10], ['S29E7', 'LECAP', '', '2027-01-29', 111.68], ['S16F7', 'LECAP', '2026-11-30', '2027-02-16', 105.668], ['S26F7', 'LECAP', '', '2027-02-26', 108.37], ['S16A7', 'LECAP', '2026-12-15', '2027-04-16', 109.865], ['T30A7', 'BONCAP', '2025-10-31', '2027-04-30', 157.34], ['T31Y7', 'BONCAP', '2025-12-15', '2027-05-31', 151.56], ['T30J7', 'BONCAP', '2026-01-14', '2027-06-30', 156.04], ['S16L7', 'LECAP', '2026-11-30', '2027-07-16', 120.444], ['S31G7', 'LECAP', '2026-12-15', '2027-08-31', 124.487]];
export const LF = [['tipo', 'Tipo', 'txt'], ['emision', 'Fecha Emisión', 'd'], ['vto', 'Fecha Vencimiento', 'd', , 'ver'], ['_'],
  ['neg', 'Fecha de negociación/licitación', 'd'], ['liq', 'Plazo de negociación/liquidación', 'liq', , 'sua'], ['fecha_calculo', 'Fecha Cálculo', 'f', 'habil(neg; liq)'], ['vto_tir', 'Fecha de vto (para TIR)', 'f', 'vto'], ['dias', 'Plazo al vencimiento residual (días)', 'n', 'vto_tir-fecha_calculo', 'ver'],
  ['tasa', 'Tasa licitada (TEM)', 'pc'], ['corte', 'Precio de compra/corte (ARS c/100 VN)', 'p', 'si(tasa>0; valor_final/(1+tasa)^(dias360(fecha_calculo; vto_tir)/30); pizarra)'], ['vpv', 'VPV (ARS c/100 VNO)', 'p', 'valor_final'], ['tirea', 'TIREA', 'pc', '(vpv/corte)^(365/dias)-1'], ['comision', 'Comisión', 'pc'], ['_'],
  ['compra', 'P(x) compra', 'p', 'pizarra*(1+comision)'], ['valor_final', 'Valor al final (c/100 VN)', 'p', , 'ver'], ['pizarra', 'P(x) de pizarra', 'p', , 'sua'], ['_'],
  ['relacion', 'Valor al final/P(x) de compra', 'r', 'valor_final/compra'], ['directo', 'Rendimiento directo', 'pc', 'relacion-1'], ['tna', 'TNA', 'pc', 'directo/dias*365', 'ama'], ['tem', 'TEM (30 días)', 'pc', '(1+directo)^(30/dias)-1'], ['_'], ['tc_equilibrio', 'Tipo de cambio de equilibrio', 'ars', 'tc*relacion']];
export const FL = LF.filter(x => x[0] != '_');
export const VARS_LET = [...FL.filter(x => !x[3] && x[0] != 'tipo').map(x => x[0]), 'tc'];

export function letras() {
  const m = new Map(LETRAS0.map(x => [x[0], { tipo: x[1], emision: x[2], vto: x[3], vf: x[4] }]));
  const vig = t => /^[ST]\d\d[A-Z]\d$/.test(t);
  for (const l of D.rend?.letras || []) if (vig(l.ticker) && !m.has(l.ticker) && l.pago_final > 0) m.set(l.ticker, { tipo: l.ticker[0] == 'T' ? 'BONCAP' : 'LECAP', emision: '', vto: l.fecha_vencimiento, vf: +l.pago_final, est: 1 });
  for (const l of D.argd || []) if (vig(l.ticker) && !m.has(l.ticker)) m.set(l.ticker, { tipo: l.ticker[0] == 'T' ? 'BONCAP' : 'LECAP', emision: '', vto: l.fechaVencimiento, vf: +(l.precioArs * (1 + l.tnaPorcentaje / 100 * l.diasAlVencimiento / 365)).toFixed(2), est: 1 });
  for (const k in S.propios) if (S.propios[k].g == 'let') { const p = S.propios[k]; m.set(k, { tipo: p.tipo, emision: p.emision, vto: p.vto, vf: p.vf }); }
  return [...m].filter(([, l]) => S.venc || nd(l.vto) > nd(hoy())).sort((a, b) => a[1].vto < b[1].vto ? -1 : 1);
}
export function letra(t, l) {
  const o = S.let[t] || {}, ad = (D.argd || []).find(x => x.ticker == t); let px = precio(t); if (!isFinite(px) && ad) px = ad.precioArs; const viva = nd(l.vto) > nd(hoy());
  const v = { tipo: o.tipo ?? l.tipo, emision: nd(o.emision ?? l.emision), vto: nd(o.vto ?? l.vto), neg: nd(o.neg ?? S.letg.neg ?? hoy()), liq: o.liq ?? S.letg.liq ?? 1, tasa: o.tasa ?? 0, comision: o.comision ?? S.letg.com ?? .003, valor_final: o.valor_final ?? (l.vf === '' ? NaN : l.vf), pizarra: o.pizarra ?? (viva ? px : NaN), tc: tcRef() };
  aplica('let', FL, v);
  if (v.dias <= 0) for (const k of ['corte', 'tirea', 'compra', 'relacion', 'directo', 'tna', 'tem', 'tc_equilibrio']) v[k] = NaN;
  v.conv360 = dias360x(v.emision, v.vto); v.tem_emision = (v.valor_final / 100) ** (30 / v.conv360) - 1;
  const r = dias360x(v.fecha_calculo, v.vto); v.tecnico = 100 * (1 + v.tem_emision) ** (dias360x(v.emision, v.fecha_calculo) / 30); v.paridad = v.pizarra / v.tecnico;
  v.tem_mercado = v.dias > 0 ? (v.valor_final / v.pizarra) ** (30 / r) - 1 : NaN; v.est = l.est && o.valor_final == null;
  return v;
}
/* Columnas de la vista por fila: [clave, título, en vista simple, ayuda] */
export const ZC = [['vto', 'Vencimiento', 1], ['dias', 'Días', 1], ['px', 'Precio (1VN)', 1, 'Precio de mercado por cada 1 valor nominal'], ['cambio', 'Cambio', 1, 'Variación del día'], ['pcom', 'Precio con comisión', 1], ['vf', 'A recibir al vto. (1VN)', 1], ['monto', 'Monto a invertir $', 0], ['vn', 'VN a recibir', 0, 'Monto dividido por el precio con comisión'], ['cant', 'Cantidad (VN)', 0], ['total', 'Total a recibir', 0], ['directo', 'Ganancia directa', 1, 'Lo que se gana hasta el vencimiento, sin anualizar'], ['tna', 'TNA', 1], ['tem', 'TEM', 1, 'Tasa efectiva de 30 días'], ['tirea', 'TIREA', 0, 'Sobre el precio sin comisión, como en la planilla'], ['pf', 'Plazo fijo', 0, 'Lo que daría el mismo monto en plazo fijo'], ['vs', 'vs Plazo fijo', 0, 'Total de la letra menos total del plazo fijo'], ['tc', 'Dólar de equilibrio', 0]];
export function filaL(t, l) {
  const v = letra(t, l), e = S.letm?.[t] || {}, p = v.compra / 100;
  const z = { t, tipo: v.tipo, vto: v.vto_tir, dias: v.dias, px: v.pizarra / 100, cambio: S.let[t]?.pizarra != null ? NaN : D.q[t]?.p ?? NaN, pcom: p, vf: v.valor_final / 100, directo: v.directo, tna: v.tna, tem: v.tem, tirea: v.tirea, tc: v.tc_equilibrio, est: v.est, pizarra: v.pizarra };
  const todo = e.m == null && e.c == null ? S.letmt : null;
  z.monto = e.c != null ? e.c * p : e.m ?? todo ?? 0; z.cant = e.c ?? 0; z.vn = e.c ?? (p > 0 ? z.monto / p : 0); z.total = z.vn * z.vf; if (!isFinite(z.total)) z.total = 0;
  z.pf = S.pf > 0 ? z.monto * (1 + S.pf * v.dias / 365) : NaN; z.vs = S.pf > 0 && z.monto > 0 ? z.total - z.pf : NaN; return z;
}
export const ZF = { vto: FMT.f, dias: FMT.n, cambio: x => isFinite(x) ? N(x) + '%' : '–', pcom: x => N(x, 4), vf: x => N(x, 4), vn: x => N(x), total: FMT.ars, directo: x => isFinite(x) ? (x > 0 ? '+' : '') + FMT.pc(x) : '–', tna: FMT.pc, tem: FMT.pc, tirea: FMT.pc, pf: FMT.ars, vs: x => isFinite(x) ? (x > 0 ? '+' : '') + N(x) : '–', tc: FMT.ars };
/* Puntos de la curva de TEM sin comisión */
export function curvaLetras() {
  const se = [{ n: 'LECAP', p: [] }, { n: 'BONCAP', p: [] }];
  for (const [t, l] of letras()) { const v = letra(t, l); if (!(v.dias > 0)) continue; const y = (v.valor_final / v.pizarra) ** (30 / v.dias) - 1; se[v.tipo == 'BONCAP' ? 1 : 0].p.push({ t, et: t, n: v.tipo, x: v.dias, y, f: [['TEM sin comisión', FMT.pc(y)], ['días al vencimiento', N(v.dias, 0)], ['precio (1VN)', N(v.pizarra / 100, 4)]] }); }
  return { series: se, junta: 1, xl: 'Días al vencimiento', yl: 'TEM' };
}
export { ds, dias360 };
