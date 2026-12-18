/* Fondos comunes de inversión: valores diarios publicados por CAFCI, a través de ArgentinaDatos */
import { avisa } from './store.js';

const API = 'https://api.argentinadatos.com/v1/finanzas/fci/';
export const CATS = [['mercadoDinero', 'Money market'], ['rentaFija', 'Renta fija'], ['rentaMixta', 'Renta mixta'], ['rentaVariable', 'Renta variable']];
export const F = { estado: 'nada', lista: [], cuentas: [], fecha: '', h30: null, error: '' };

const trae = async u => { const r = await fetch(u); if (!r.ok) throw Error('respondió ' + r.status); return r.json(); };
const dif = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
/* Moneda según el nombre del fondo: CAFCI no la publica por separado en esta fuente */
export const moneda = n => /linked|d[oó]lar\s*link|\bD\.?L\.?\b/i.test(n) ? 'DL' : /d[oó]lar|dolares|\busd\b|u\$s|\bus\$/i.test(n) ? 'USD' : 'ARS';
export const MON = { ARS: 'Pesos', USD: 'Dólares', DL: 'Dólar linked' };

export async function cargaFci() {
  if (F.estado == 'cargando' || F.estado == 'listo') return;
  F.estado = 'cargando'; avisa();
  try {
    const [res, otros] = await Promise.all([Promise.all(CATS.map(([c]) => Promise.all([trae(API + c + '/ultimo'), trae(API + c + '/penultimo')]))), trae(API + 'otros/ultimo').catch(() => [])]);
    const L = [];
    res.forEach(([u, p], i) => {
      const pm = new Map(p.map(x => [x.fondo, x]));
      for (const x of u) {
        if (!(x.vcp > 0)) continue;
        const a = pm.get(x.fondo), d = a && a.vcp > 0 ? dif(x.fecha, a.fecha) : 0, r = d > 0 ? x.vcp / a.vcp - 1 : NaN;
        const [base, clase] = x.fondo.split(/\s+-\s+Clase\s+/i);
        L.push({ n: x.fondo, base: base.trim(), clase: clase ? clase.trim() : '', cat: CATS[i][0], catn: CATS[i][1], hor: x.horizonte || '', fecha: x.fecha, vcp: x.vcp, pat: x.patrimonio, ccp: x.ccp, mon: moneda(x.fondo), rd: r, dd: d, tna: d > 0 ? r * 365 / d : NaN, ley: /27\.?743|27\.?260|decreto 99/i.test(x.fondo) });
      }
    });
    F.fecha = L.reduce((m, x) => x.fecha > m ? x.fecha : m, '');
    /* Solo fondos con valor de los últimos 7 días: los demás están liquidados o no informan */
    F.lista = L.filter(x => dif(F.fecha, x.fecha) <= 7);
    F.cuentas = otros.filter(x => x.tna > 0).sort((a, b) => b.tna - a.tna);
    F.estado = 'listo'; avisa();
    hist30();
  } catch (e) { F.estado = 'error'; F.error = e.message == 'Failed to fetch' ? 'no se pudo conectar con ArgentinaDatos' : e.message; avisa(); }
}
/* Rendimiento de 30 días: busca el valor de cuotaparte de hace un mes (hasta 6 días hábiles hacia atrás) */
async function hist30() {
  const base = new Date(F.fecha + 'T12:00:00'); base.setDate(base.getDate() - 30);
  const m = new Map();
  for (let k = 0; k < 14; k++) {
    const d = new Date(base); d.setDate(d.getDate() - k); const s = d.toISOString().slice(0, 10).replace(/-/g, '/');
    const r = await Promise.all(CATS.map(([c]) => trae(API + c + '/' + s).catch(() => [])));
    r.flat().forEach(x => { if (x.vcp > 0 && !m.has(x.fondo)) m.set(x.fondo, x); });
    if (m.size > F.lista.length * .9) break;
  }
  let n = 0;
  for (const x of F.lista) { const a = m.get(x.n); if (a) { const d = dif(x.fecha, a.fecha); if (d >= 25 && d <= 45) { x.r30 = x.vcp / a.vcp - 1; x.d30 = d; x.tna30 = x.r30 * 365 / d; n++; } } }
  F.h30 = n; avisa();
}
/* Top 5 por moneda: rendimiento de 30 días si hay datos suficientes, si no la tasa anual del último día.
   Se dejan afuera las clases de blanqueo (leyes 27.260 y 27.743) y los fondos chicos (menos patrimonio que la mediana de su moneda). */
export function top(mon, cat) {
  const l = F.lista.filter(x => x.mon == mon && !x.ley && x.pat > 0 && (!cat || x.cat == cat));
  if (!l.length) return { usa: '', l: [] };
  const pats = l.map(x => x.pat).sort((a, b) => a - b), med = pats[Math.floor(pats.length / 2)];
  const g = l.filter(x => x.pat >= med);
  /* Preferencia: rendimiento de 30 días (descarta saltos de más de 30% que suelen ser errores de carga) */
  const c30 = g.filter(x => isFinite(x.r30) && Math.abs(x.r30) < .3);
  if (c30.length >= 5) return { usa: 'r30', l: c30.sort((a, b) => b.r30 - a.r30).slice(0, 5) };
  /* Sin datos de 30 días: tasa anual del último día, sin saltos diarios mayores al 1% */
  const c1 = g.filter(x => isFinite(x.tna) && x.rd !== 0 && Math.abs(x.rd) < .01);
  return { usa: 'tna', l: c1.sort((a, b) => b.tna - a.tna).slice(0, 5) };
}
