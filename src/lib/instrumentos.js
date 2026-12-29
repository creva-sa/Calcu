/* Bonos y ON: flujo de fondos, rendimiento directo, TIR y duration (Hoja2 y Hoja3 de Ejemplo.xlsx) */
import { nd, tirnoper, duracion } from './motor.js';
import { S, D } from './store.js';
import { aplica } from './formulas.js';
import { habil } from './fechas.js';
import { flujos, cotiza, precio as precioDe, tcRef, simbolo } from './mercado.js';
import { hoy, FMT, N, fch } from './util.js';

export const BF = [['nominales', 'CANTIDAD DE NOMINALES', 'n', 'capital/(precio*(1+comision)/100)'], ['directo', 'RENDIMIENTO DIRECTO (intereses de 12 meses / capital)', 'pc', 'nominales*interes_12m_c100/100/capital', 'ver']];
export const VARS_INST = ['capital', 'precio', 'comision', 'interes_12m_c100', 'total_c100'];
/* ON y bonos en pesos: el capital se pone en pesos y se compra la especie en pesos (terminada en O); los nominales, el flujo, la TIR y el resultado
   quedan en dólares. El capital y el precio en pesos se pasan a dólares con el dólar elegido (por defecto, el de referencia: MEP) */
export const enPesos = g => (g == 'on' || g == 'bono') && S.bg[g]?.mon == 'ARS';
export const tcCobro = g => S.bg[g]?.tcc ?? tcRef();
export function calc(g, k, o, px, vnFijo) {
  const gl = S.bg[g] || {}, ars = enPesos(g), st = S.inst[k] || {}, m = gl.m || 'D', neg = nd(gl.fecha ?? hoy()), t0 = habil(neg, +(gl.liq ?? 1));
  const tc0 = ars ? tcCobro(g) : 1, capP = ars ? gl.capitalP ?? 1e6 : NaN;
  const pr = px ?? (ars ? st.precioP ?? precioDe(simbolo(g, k, o, 'P')) : st.precio ?? cotiza(g, k, o, m));
  const fl = flujos(k, o), fut = fl.map((x, i) => [...x, i]).filter(x => nd(x[0]) > t0); const s12 = fut.filter(x => nd(x[0]) <= t0 + 365).reduce((a, x) => a + x[1], 0);
  /* Nominales fijados por el usuario: el capital pasa a ser nominales × precio × (1 + comisión) / 100 */
  const vn = vnFijo > 0 ? vnFijo : gl.vn > 0 ? gl.vn : null, com = gl.com ?? 0, capU = vn ? vn * (ars ? pr / tc0 : pr) * (1 + com) / 100 : null;
  const v = aplica('inst', BF, { capital: vn ? capU : ars ? capP / tc0 : gl.capital ?? (g == 'on' ? 1000 : 10000), precio: ars ? pr / tc0 : pr, comision: gl.com ?? 0, interes_12m_c100: s12, total_c100: fut.reduce((a, x) => a + x[1] + x[2], 0) });
  v.ars = ars; v.tc0 = tc0; v.t0 = t0; v.neg = neg; v.fut = fut.map(x => ({ d: x[0], i: x[3], int: x[1] * v.nominales / 100, am: x[2] * v.nominales / 100 }));
  const F = [[t0, -v.capital], ...v.fut.map(x => [nd(x.d), x.int + x.am])];
  v.tir = isFinite(v.nominales) && v.capital > 0 ? tirnoper(F) : NaN; v.dur = isFinite(v.tir) ? duracion(F, v.tir, t0) : NaN; v.total = v.fut.reduce((a, x) => a + x.int + x.am, 0); v.res = v.total - v.capital;
  v.vnFijo = !!vn;
  if (ars) { v.capitalP = vn ? capU * tc0 : capP; v.precioP = pr; v.tcImp = pr / cotiza(g, k, o, 'D'); }
  /* Valor técnico = valor residual (amortizaciones pendientes) + intereses corridos desde el último pago; paridad = precio / valor técnico */
  const pas = fl.filter(x => nd(x[0]) <= t0), prox = fut[0], ini = pas.at(-1)?.[0] ?? o.desde ?? o.emision;
  v.residual = fut.reduce((a, x) => a + x[2], 0);
  v.corrido = prox && ini && nd(prox[0]) > nd(ini) ? prox[1] * Math.min(1, Math.max(0, (t0 - nd(ini)) / (nd(prox[0]) - nd(ini)))) : NaN;
  v.vt = v.residual + v.corrido; v.paridad = v.vt > 0 ? v.precio / v.vt : NaN;
  return v;
}
/* Rangos de TIR para colorear las curvas (cortes editables, en tanto por uno) */
export const CORTES0 = { on: [.06, .08, .1], bono: [.08, .11, .14] };
export const COL_TIR = ['#2b8a3e', '#82b21b', '#e6a100', '#e8590c', '#c92a2a', '#862e9c'];
export const cortesTIR = g => (S.rangos?.[g]?.length ? S.rangos[g] : CORTES0[g] || CORTES0.bono).slice(0, 5);
/* Puntos de la curva TIR contra duration */
export function curvaInst(g, R) {
  const on = g == 'on', se = on ? [{ n: 'ON en dólares', p: [], fit: 1 }] : [{ n: 'Bonar 2029 a 2041, ley argentina (AL y AE)', p: [], fit: 1 }, { n: 'Global, ley Nueva York (GD)', p: [], fit: 1 }, { n: 'Bonar AO y AN, BOPREAL y propios', p: [] }];
  for (const r of R) se[on || /^(AL|AE)\d/.test(r.t) ? 0 : /^GD\d/.test(r.t) ? 1 : 2].p.push({ t: r.t, et: r.t + (on ? 'O' : ''), n: r.n, x: r.dur, y: r.tir, w: D.q[r.t + 'D']?.v || 0, f: [['TIR', FMT.pc(r.tir)], ['años de duration', N(r.dur)], ['precio en USD', N(r.precio)], ['vencimiento', fch(r.vto)]] });
  return { series: se, junta: on, sel: S[g], dx: .25, xl: 'Duration (años)', yl: 'TIR', rangos: cortesTIR(g).length ? { cortes: cortesTIR(g), col: COL_TIR } : null };
}
