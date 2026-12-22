/* Dólar: cotizaciones, MEP/CCL implícitos por bono y calculadora de dólar MEP (copia de libro11.xlsx) */
import { S, D } from './store.js';

export const CASAS_D = [['oficial', 'Oficial (BNA)'], ['blue', 'Blue'], ['bolsa', 'MEP'], ['contadoconliqui', 'Contado con liquidación'], ['mayorista', 'Mayorista (A3500)'], ['cripto', 'Cripto'], ['tarjeta', 'Tarjeta']];
export const cotiz = k => { const x = D.dolx?.[k]; return x ? x : D.dol?.[k] ? { n: k, v: D.dol[k] } : null; };

const q = t => D.q[t] || {};
const pos = x => x > 0 ? x : NaN;
export const BONOS_MEP = ['AL30', 'GD30', 'AL29', 'GD29', 'AL35', 'GD35', 'AE38', 'GD38', 'AL41', 'GD41', 'AN29', 'AO27', 'AO28', 'AO29'];
/* Comprar dólares: compro el bono en pesos (punta vendedora) y lo vendo en dólares (punta compradora). Vender dólares: al revés. */
export function implicitos() {
  return BONOS_MEP.map(t => {
    const a = q(t), d = q(t + 'D'), c = q(t + 'C');
    const mep = pos(a.c) / pos(d.c), ccl = pos(a.c) / pos(c.c);
    return { t, ars: pos(a.c), usd: pos(d.c), mep, mepC: pos(a.a) / pos(d.b), mepV: pos(a.b) / pos(d.a), ccl, canje: ccl / mep - 1, vol: d.v };
  }).filter(x => isFinite(x.mep) || isFinite(x.ccl));
}

/* Valores por defecto de la calculadora, tomados del mercado */
export function mepDef() {
  const b = S.mep?.bono || 'AL30', a = q(b), d = q(b + 'D');
  return { bono: b, bna: cotiz('oficial')?.v ?? 1645, recargo: .3, px: pos(a.a) || pos(a.c) || 87240, pxu: pos(d.b) || pos(d.c) || 52.82, cant: 10000, arC: .001, arV: .001, dm: .0001000001, min: 30, bonif: false, fv: .9902, modo: 'cant', pesos: 1e6, usd: 1000 };
}
/* Compra de dólares MEP: compra del bono en pesos (punta vendedora) y venta en dólares (punta compradora).
   Cada pata paga sus gastos en su moneda: los de la compra se suman a los pesos pagados y los de la venta
   se descuentan de los dólares cobrados. El arancel de venta tiene un mínimo en pesos, que se pasa a dólares con el BNA.
   (La planilla original cobraba el arancel de venta dos veces y en pesos; se corrigió el 22/12/2026.) */
const gastosUSD = (o, U) => { const ar = o.bonif ? 0 : Math.max(o.min / o.bna, U * o.arV), de = U * o.dm; return [ar, de, U - ar - de]; };
export function mep() {
  const o = { ...mepDef(), ...(S.mep || {}) };
  /* compatibilidad: antes había un solo arancel para compra y venta */
  if (S.mep?.ar != null) { if (S.mep.arC == null) o.arC = S.mep.ar; if (S.mep.arV == null) o.arV = S.mep.ar; }
  const p8 = o.px / 100, p17 = o.pxu / 100;
  let cant = o.cant;
  if (o.modo == 'pesos') cant = Math.floor(o.pesos / (p8 * (1 + o.arC + o.dm)));
  if (o.modo == 'usd') { /* la menor cantidad de bonos que deja al menos esos dólares netos de gastos */
    cant = Math.max(1, Math.ceil(o.usd / (p17 * (1 - o.arV - o.dm))));
    while (cant > 1 && gastosUSD(o, (cant - 1) * p17)[2] >= o.usd) cant--;
    while (gastosUSD(o, cant * p17)[2] < o.usd && cant < 1e9) cant++;
  }
  const D9 = cant * p8, D10 = D9 * o.arC, D11 = D9 * o.dm, D12 = D9 + D10 + D11;
  const D18 = cant * p17, [D19, D20, D26] = gastosUSD(o, D18), D23 = D19 + D20;
  const D25 = D12, D28 = D25 / D26, G19 = o.px / o.pxu, G23 = G19 * o.fv;
  const sobra = o.modo == 'pesos' ? o.pesos - D12 : o.modo == 'usd' ? D26 - o.usd : 0;
  return { ...o, cant, p8, p17, D9, D10, D11, D12, D18, D19, D20, D23, D25, D26, D28, G19, G23, sobra, tarjeta: o.bna * (1 + o.recargo), costo: D28 / G19 - 1,
    gC: (D10 + D11) / D9, gV: D23 / D18 };
}

/* Venta de dólares MEP: compra del bono en dólares (punta vendedora) y venta en pesos (punta compradora).
   Los gastos de la pata en dólares se cobran en dólares y los de la pata en pesos, en pesos. */
export function mepVenta() {
  const o = { ...mepDef(), ...(S.mep || {}) }, b = o.bono, a = q(b), d = q(b + 'D');
  if (S.mep?.ar != null) { if (S.mep.arC == null) o.arC = S.mep.ar; if (S.mep.arV == null) o.arV = S.mep.ar; }
  const px = S.mep?.pxV ?? (pos(a.b) || pos(a.c) || 87240), pxu = S.mep?.pxuV ?? (pos(d.a) || pos(d.c) || 52.82), obj = S.mep?.usdVender ?? 1000;
  const p = px / 100, pu = pxu / 100;
  /* Con los dólares a vender se compran los bonos en USD (incluidos sus gastos); se redondea hacia abajo para no pasarse */
  const cant = Math.floor(obj / (pu * (1 + o.arC + o.dm)));
  const U1 = cant * pu, U2 = U1 * o.arC, U3 = U1 * o.dm, UT = U1 + U2 + U3;
  const P1 = cant * p, P2 = o.bonif ? 0 : Math.max(o.min, P1 * o.arV), P3 = P1 * o.dm, PT = P1 - P2 - P3;
  const bruto = px / pxu, tc = PT / UT;
  return { ...o, px, pxu, obj, cant, p, pu, U1, U2, U3, UT, P1, P2, P3, PT, bruto, tc, costo: 1 - tc / bruto, tarjeta: o.bna * (1 + o.recargo), sobra: obj - UT, gC: (U2 + U3) / U1, gV: (P2 + P3) / P1 };
}
