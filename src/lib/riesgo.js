/* Riesgo de la cartera: VaR, CVaR, aporte de cada activo, estrés y Montecarlo.
   Todo se calcula en el navegador, en dólares MEP. El historial se baja completo, así que el pedido no revela qué tiene el comitente. */
import { avisa, S } from './store.js';
import { SECT, ARG } from './cartera.js';

export const H = { estado: 'nada', d: null, error: '' };
export async function cargaHist() {
  if (H.estado == 'cargando' || H.estado == 'listo') return;
  H.estado = 'cargando'; avisa();
  for (const u of ['./datos/historial.json', 'https://raw.githubusercontent.com/creva-sa/Calcu/datos/historial.json']) try {
    const r = await fetch(u); if (!r.ok) throw Error('respondió ' + r.status);
    const d = await r.json(); if (!d.f?.length || !d.s) throw Error('archivo incompleto');
    H.d = d; H.estado = 'listo'; avisa(); return;
  } catch (e) { H.error = e.message; }
  H.estado = 'error'; avisa();
}

/* ---------- Series ---------- */
const PESOS = 'pesos', USD = 'usd';
/* Tipo de riesgo de una tenencia: define su sustituto y su impacto en cada escenario */
export function factor(p) {
  const { clase, sub } = p.c;
  if (clase == 'Liquidez') return /D[oó]lar/.test(sub) ? USD : PESOS;
  if (clase == 'Renta fija en pesos') return PESOS;
  if (clase == 'FCI') return sub == 'Renta fija en dólares' ? 'on' : sub == 'Renta variable' ? 'acc' : PESOS;
  if (clase == 'Criptomonedas') return sub == 'Stablecoins' ? USD : 'cri';
  if (clase == 'CEDEAR') return p.c.sector == 'Criptomonedas' ? 'cri' : 'ced';
  if (clase == 'Bonos soberanos en dólares' && /^(BP|AO|AN)/i.test(p.t)) return 'soc';
  return { 'Bonos soberanos en dólares': 'sob', 'Bonos subsoberanos': 'sub', 'Obligaciones negociables': 'on' }[clase] || 'acc';
}
export const FACT = { usd: 'Dólares', pesos: 'Pesos, letras y fondos en pesos', sob: 'Bonos soberanos', soc: 'BOPREAL y bonos AO y AN', sub: 'Bonos subsoberanos', on: 'Obligaciones negociables', acc: 'Acciones argentinas', ced: 'CEDEAR', cri: 'Criptomonedas' };
export const BETA_ON = .3, BETA_SUB = .5;
const EQ = { IBIT: 'BTC', FBTC: 'BTC', BITO: 'BTC', ETHA: 'ETH', ETHE: 'ETH', DIS: 'DISN' };
const desv = a => { const v = a.filter(x => x != null), m = media(v); return Math.sqrt(v.reduce((q, x) => q + (x - m) ** 2, 0) / Math.max(1, v.length - 1)); };
/* Rendimientos diarios de un índice; donde falta el dato devuelve null y el próximo dato acumula el movimiento */
const rend = a => { const r = Array(a.length).fill(null); let u = null; for (let i = 0; i < a.length; i++) if (a[i] != null) { if (u != null) r[i] = a[i] / a[u] - 1; u = i; } else if (u != null) r[i] = 0; return r; };
const prom = L => L[0].map((_, i) => { const v = L.map(x => x[i]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
export function series(P, d, desde) {
  const s = d.s, n = d.f.length, cero = Array(n).fill(0), R = t => s[t] && rend(s[t]);
  const canasta = ts => { const l = ts.map(R).filter(Boolean); return l.length ? prom(l) : cero; };
  const sob = canasta(['GD30', 'GD35', 'AL30']), por = (a, k) => a.map(x => x * k);
  const base = { usd: cero, pesos: d.mep.map((x, i) => i ? d.mep[i - 1] / x - 1 : 0), sob, soc: por(sob, BETA_SUB), sub: por(sob, BETA_SUB), on: por(sob, BETA_ON), acc: canasta(['GGAL', 'YPFD', 'PAMP', 'BMA']), ced: canasta(['SPY']), cri: canasta(['BTC']) };
  const mitad = `${BETA_SUB * 100}% del movimiento de los soberanos`, NOM = { usd: 'Dólares: sin variación', pesos: 'variación del dólar MEP', sob: 'promedio de GD30, GD35 y AL30', soc: mitad, sub: mitad, on: `${BETA_ON * 100}% del movimiento de los soberanos`, acc: 'promedio de GGAL, YPFD, PAMP y BMA', ced: 'SPY', cri: 'Bitcoin' };
  /* Acción o CEDEAR sin historial: promedio de los activos del mismo rubro, llevado a la volatilidad típica de uno solo */
  const pares = (p, k) => {
    if (k != 'ced' && k != 'acc' || p.c.clase == 'FCI' || p.c.sector == 'Índices y ETF') return null;
    const loc = p.c.clase == 'Acciones argentinas', Z0 = Object.keys(SECT).filter(t => s[t] && ARG.includes(t) == loc && !['Índices y ETF', 'Criptomonedas'].includes(SECT[t][0])), L = Z0.filter(t => SECT[t][0] == p.c.sector), l = L.filter(t => SECT[t][1] == p.c.sub), u = l.length > 1 ? l : L.length > 1 ? L : Z0; if (u.length < 2) return null;
    const rs = u.map(R), m = prom(rs), e = media(rs.map(desv)) / desv(m), n = u == l ? 'de ' + p.c.sub : u == L ? 'de ' + p.c.sector : 'de todos los rubros'; return { r: por(m, e), n: `promedio de ${u.length} ${loc ? 'acciones' : 'CEDEAR'} ${n}` };
  };
  return P.map(p => {
    const t = p.t.toUpperCase().replace(/\s+/g, ''), k = factor(p);
    if (k == USD) return { r: cero, propio: 1, fte: NOM.usd };
    if (p.c.clase == 'Liquidez') return { r: base.pesos, propio: 1, fte: 'Variación del dólar MEP' };
    const c = p.c.clase == 'FCI' ? null : [t, t.replace(/[DC]$/, ''), t.replace(/[DC]$/, 'O')].find(x => s[x]) || (EQ[t] && s[EQ[t]] ? EQ[t] : null);
    const q = pares(p, k), sus = q ? q.r : base[k], ns = q ? q.n : NOM[k];
    if (!sus.some(x => x)) throw Error('No hay historial para estimar ' + p.t);
    if (!c) return { r: sus, propio: 0, fte: 'Sustituto: ' + ns };
    const r = R(c), v = r.slice(desde), prop = v.filter(x => x != null).length / v.length;
    return { r: r.map((x, i) => x ?? sus[i]), propio: prop, fte: prop > .98 ? { BTC: 'Historial de Bitcoin', ETH: 'Historial de Ethereum' }[c] || 'Historial propio' : `Historial propio ${Math.round(prop * 100)}%; resto, ${ns}` };
  });
}

/* ---------- Medidas ---------- */
export const Z = { .95: [1.644854, .103136], .99: [2.326348, .026652] };
const media = a => a.reduce((x, y) => x + y, 0) / a.length;
/* Pérdida máxima esperable con confianza c (VaR) y pérdida promedio cuando se la supera (CVaR), como fracciones positivas */
export function cola(x, c) { const o = Float64Array.from(x).sort(), k = Math.max(1, Math.floor(o.length * (1 - c) + 1e-9)); return { var: Math.max(0, -o[k - 1]), cvar: Math.max(0, -media(o.slice(0, k))) }; }
export const ventanas = (r, h) => { const o = []; for (let i = h; i <= r.length; i++) { let v = 1; for (let j = i - h; j < i; j++) v *= 1 + r[j]; o.push(v - 1); } return o; };
export function mide(P, d, { conf, h, anios }) {
  const n = d.f.length, desde = Math.max(1, n - anios * 252), T = P.reduce((a, p) => a + p.usd, 0), w = P.map(p => p.usd / T), X = series(P, d, desde), R = X.map(x => x.r.slice(desde));
  const rp = R[0].map((_, i) => R.reduce((a, r, j) => a + w[j] * r[i], 0)), m = media(rp), va = rp.reduce((a, x) => a + (x - m) ** 2, 0) / (rp.length - 1), sd = Math.sqrt(va), [z, fi] = Z[conf];
  /* Sin la tendencia del período: una suba fuerte y larga haría parecer chico el riesgo a varias ruedas */
  const hist = cola(ventanas(rp.map(x => x - m), h), conf), par = { var: z * sd * Math.sqrt(h), cvar: fi / (1 - conf) * sd * Math.sqrt(h) };
  let v = 1, pico = 1, mdd = 0, mi = 0, pi = 0, pk = 0; rp.forEach((x, i) => { v *= 1 + x; if (v > pico) { pico = v; pk = i; } const q = v / pico - 1; if (q < mdd) { mdd = q; mi = i; pi = pk; } });
  const act = P.map((p, j) => { const mj = media(R[j]), cov = R[j].reduce((a, x, i) => a + (x - mj) * (rp[i] - m), 0) / (rp.length - 1), vj = R[j].reduce((a, x) => a + (x - mj) ** 2, 0) / (rp.length - 1); return { t: p.t, w: w[j], usd: p.usd, vol: Math.sqrt(vj * 252), ap: va > 1e-18 ? w[j] * cov / va : 0, propio: X[j].propio, fte: X[j].fte }; }).sort((a, b) => b.ap - a.ap);
  const vi = act.reduce((a, x) => a + Math.abs(x.w) * x.vol, 0), vol = sd * Math.sqrt(252);
  return { T, rp, hist, par, vol, div: vi > 0 ? 1 - vol / vi : 0, mdd: -mdd, mddD: d.f[desde + pi], mddH: d.f[desde + mi], act, cob: act.reduce((a, x) => a + x.w * x.propio, 0), ini: d.f[desde], fin: d.f[n - 1], ruedas: rp.length };
}

/* ---------- Escenarios de estrés: supuestos por tipo de activo, en USD MEP, modificables ---------- */
export const ESC = {
  paso: ['PASO 2019', 'Un día: 12/08/2019', { usd: 0, pesos: -.2, sob: -.25, soc: -.12, sub: -.15, on: -.08, acc: -.48, ced: 0, cri: 0 }],
  r20: ['Pandemia y reestructuración 2020', 'Febrero y marzo de 2020', { usd: 0, pesos: -.12, sob: -.4, soc: -.2, sub: -.35, on: -.25, acc: -.55, ced: -.34, cri: -.35 }],
  fx: ['Salto cambiario', 'El dólar MEP sube 40%', { usd: 0, pesos: -.286, sob: -.1, soc: -.05, sub: -.08, on: -.03, acc: -.1, ced: 0, cri: 0 }],
  glo: ['Caída global tipo 2022', 'Suba de tasas en EE. UU.', { usd: 0, pesos: -.05, sob: -.2, soc: -.1, sub: -.1, on: -.08, acc: -.1, ced: -.25, cri: -.6 }]
};
export const golpe = (e, k) => S.resc?.[e]?.[k] ?? ESC[e][2][k];
export const estres = P => { const T = P.reduce((a, p) => a + p.usd, 0); return Object.fromEntries(Object.keys(ESC).map(e => [e, P.reduce((a, p) => a + p.usd / T * golpe(e, factor(p)), 0)])); };

/* ---------- Montecarlo ---------- */
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BLOQUE = 10, FREC = 1 / (10 * 252);
/* Repite al azar tramos de 10 ruedas del historial: conserva las caídas bruscas y las rachas, sin suponer una distribución normal.
   shock: golpe del escenario PASO 2019, una vez cada 10 años en promedio (0 = no se incluye) */
function camino(rp, rnd, dias, m, shock, cada) {
  const n = rp.length, mu = media(rp); let i = 0, q = 0;
  for (let t = 0; t < dias; t++) { if (!q) { i = Math.floor(rnd() * n); q = BLOQUE; } let f = 1 + rp[i] - mu + m; if (shock && rnd() < FREC) f *= 1 + shock; i = (i + 1) % n; q--; cada(f, t); }
}
export function mcVar(rp, h, conf, shock, N = 20000) { const rnd = azar(7), o = new Float64Array(N); for (let k = 0; k < N; k++) { let v = 1; camino(rp, rnd, h, 0, shock, f => { v *= f; }); o[k] = v - 1; } return cola(o, conf); }
export const QS = [.05, .25, .5, .75, .95];
export function proyecta(rp, { T, anios, mu, aporte, shock, meta }, N = 4000) {
  const rnd = azar(11), M = anios * 12, m = (1 + mu) ** (1 / 252) - 1, V = Array.from({ length: M + 1 }, () => new Float64Array(N)); let peor = new Float64Array(N);
  for (let k = 0; k < N; k++) { let v = T, u = 1, pico = 1, dd = 0; V[0][k] = v; camino(rp, rnd, M * 21, m, shock, (f, t) => { v *= f; u *= f; if (u > pico) pico = u; if (u / pico - 1 < dd) dd = u / pico - 1; if ((t + 1) % 21 == 0) { v = Math.max(0, v + aporte); V[(t + 1) / 21][k] = v; } }); peor[k] = dd; }
  const fin = V[M], puesto = T + aporte * M, q = a => { const o = a.slice().sort(); return QS.map(p => o[Math.min(N - 1, Math.floor(p * N))]); };
  return { b: V.map(q), puesto, pierde: fin.filter(x => x < puesto).length / N, llega: meta > 0 ? fin.filter(x => x >= meta).length / N : null, peor: -peor.sort()[Math.floor(N / 2)], N };
}
